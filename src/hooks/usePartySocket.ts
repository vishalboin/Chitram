import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  db,
  handleFirestoreError,
  signInWithGoogle,
  signOutFirebase,
  subscribeToAuth,
} from '../firebase';
import {
  FirestorePartyRoomDoc,
  applyAddBot,
  applyAdvancePopFreeze,
  applyFuseMeltdown,
  applyJoinRoom,
  applyLeaveRoom,
  applyLoadNextPrompt,
  applyRemoveBot,
  applyStartOrRematch,
  applyTurnSubmission,
  buildInitialRoomDoc,
  toClientRoomState,
  toPublicRoomSummary,
} from '../engine/firebasePartyLogic';
import { LocalPartySession } from '../engine/localPartySession';
import {
  generateRoomCode,
  getNextAlivePlayerId,
  pickBotAnswer,
  rollFuseDurationMs,
  sanitizeRoomCode,
} from '../engine/partyEngine';
import { normalizeTeluguPhonetic } from '../engine/phonetic';
import { buildRoundFromQuestion, getPartyReadyQuestions, getQuestionBank } from '../engine/questionBank';
import { RoundPrompt } from '../types/game';
import {
  ClientToServerMessage,
  PartyRoomState,
  PublicRoomSummary,
  ServerToClientMessage,
} from '../types/party';

export type PartyTransportState = 'connecting' | 'firebase' | 'auth-required' | 'offline';

let cachedPartyPool: ReturnType<typeof getPartyReadyQuestions> | null = null;
function getPartyPool() {
  if (!cachedPartyPool) {
    cachedPartyPool = getPartyReadyQuestions(25);
  }
  return cachedPartyPool;
}

const hydratedPromptCache = new Map<string, RoundPrompt>();

function hydratePromptByKey(promptKey: string, roundNumber: number): RoundPrompt | null {
  const cacheKey = `${promptKey}:${roundNumber}`;
  const cached = hydratedPromptCache.get(cacheKey);
  if (cached) return cached;

  const entry = getQuestionBank().find((q) => q.key === promptKey);
  if (!entry) return null;
  const built = buildRoundFromQuestion(entry, roundNumber);
  if (built) {
    if (hydratedPromptCache.size > 40) {
      hydratedPromptCache.clear();
    }
    hydratedPromptCache.set(cacheKey, built);
  }
  return built;
}

function pickRandomPartyPrompt(
  usedPromptKeys: string[],
  nextRoundNumber: number
): { roundPrompt: RoundPrompt; promptKey: string } {
  const pool = getPartyPool();
  const usedSet = new Set(usedPromptKeys);
  let candidates = pool.filter((item) => !usedSet.has(item.entry.key));
  if (candidates.length === 0) {
    candidates = pool;
  }
  for (let attempt = 0; attempt < 8; attempt++) {
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    if (!picked) break;
    const roundPrompt = buildRoundFromQuestion(picked.entry, nextRoundNumber);
    if (roundPrompt) {
      return { roundPrompt, promptKey: picked.entry.key };
    }
  }
  const fallback = pool[0];
  return {
    roundPrompt: buildRoundFromQuestion(fallback.entry, nextRoundNumber)!,
    promptKey: fallback.entry.key,
  };
}

function isPermissionDeniedError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return msg.includes('missing or insufficient permissions') || msg.includes('permission-denied');
}

export function usePartySocket() {
  const localSessionRef = useRef<LocalPartySession | null>(null);
  const activeRoomCodeRef = useRef<string | null>(null);
  const roomDocRef = useRef<FirestorePartyRoomDoc | null>(null);
  const hostActionInFlightRef = useRef(false);
  const unmountedRef = useRef(false);

  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [remoteRoomDoc, setRemoteRoomDoc] = useState<FirestorePartyRoomDoc | null>(null);
  const [localRoomState, setLocalRoomState] = useState<PartyRoomState | null>(null);
  const [localPlayerId, setLocalPlayerId] = useState<string | null>(null);
  const [localTyping, setLocalTyping] = useState<{ playerId: string; text: string } | null>(null);
  const [uiNowMs, setUiNowMs] = useState<number>(() => Date.now());
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const [rejection, setRejection] = useState<{
    key: number;
    reason: string;
    isTrap: boolean;
  } | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  const isVerifiedUser = Boolean(authUser && authUser.emailVerified);
  const transport: PartyTransportState = !authReady
    ? 'connecting'
    : isVerifiedUser
    ? 'firebase'
    : 'auth-required';
  const connected = transport === 'firebase';

  const handleLocalMessage = useCallback((msg: ServerToClientMessage) => {
    if (unmountedRef.current) return;
    switch (msg.type) {
      case 'session:welcome':
        setLocalPlayerId(msg.playerId);
        break;
      case 'room:state':
        setLocalRoomState(msg.state);
        setErrorMessage(null);
        break;
      case 'room:error':
        setErrorMessage(msg.message);
        break;
      case 'game:reject':
        setRejection({
          key: Date.now(),
          reason: msg.reason,
          isTrap: msg.isTrap,
        });
        break;
    }
  }, []);

  // Track Firebase Auth state
  useEffect(() => {
    unmountedRef.current = false;
    const unsubscribe = subscribeToAuth((user) => {
      if (unmountedRef.current) return;
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setActiveRoomCode(null);
        activeRoomCodeRef.current = null;
        setRemoteRoomDoc(null);
        roomDocRef.current = null;
        setPublicRooms([]);
      }
    });
    return () => {
      unmountedRef.current = true;
      unsubscribe();
      localSessionRef.current?.dispose();
      localSessionRef.current = null;
    };
  }, []);

  // Live subscription to active public waiting rooms (ONLY when signed in and in lobby)
  useEffect(() => {
    if (!authReady || !isVerifiedUser || activeRoomCode || localRoomState) {
      return;
    }

    const q = query(
      collection(db, 'partyRooms'),
      where('status', '==', 'active'),
      where('isPublic', '==', true),
      where('phase', '==', 'waiting'),
      limit(20)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (unmountedRef.current) return;
        const docs: FirestorePartyRoomDoc[] = [];
        snapshot.forEach((docSnap) => {
          docs.push(docSnap.data() as FirestorePartyRoomDoc);
        });
        docs.sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0));
        setPublicRooms(docs.map(toPublicRoomSummary));
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'partyRooms');
        } catch (wrapped) {
          if (isPermissionDeniedError(error)) {
            setFatalError(wrapped as Error);
          } else {
            setErrorMessage('Could not load public rooms. Check your connection.');
          }
        }
      }
    );

    return () => unsubscribe();
  }, [authReady, isVerifiedUser, activeRoomCode, localRoomState]);

  // Live subscription to active room document
  useEffect(() => {
    if (!authReady || !isVerifiedUser || !activeRoomCode) {
      return;
    }

    const roomPath = `partyRooms/${activeRoomCode}`;
    const roomRef = doc(db, 'partyRooms', activeRoomCode);
    const unsubscribe = onSnapshot(
      roomRef,
      (snap) => {
        if (unmountedRef.current) return;
        if (!snap.exists()) {
          setActiveRoomCode(null);
          activeRoomCodeRef.current = null;
          setRemoteRoomDoc(null);
          roomDocRef.current = null;
          setErrorMessage('Room was closed.');
          return;
        }
        const data = snap.data() as FirestorePartyRoomDoc;
        if (data.status === 'closed' || (authUser && !data.memberUids.includes(authUser.uid))) {
          setActiveRoomCode(null);
          activeRoomCodeRef.current = null;
          setRemoteRoomDoc(null);
          roomDocRef.current = null;
          return;
        }
        roomDocRef.current = data;
        setRemoteRoomDoc(data);
        setUiNowMs(Date.now());
        setErrorMessage(null);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, roomPath);
        } catch (wrapped) {
          if (isPermissionDeniedError(error)) {
            setFatalError(wrapped as Error);
          } else {
            setErrorMessage('Lost sync with live room.');
          }
        }
      }
    );

    return () => unsubscribe();
  }, [authReady, isVerifiedUser, activeRoomCode, authUser]);

  // Helper to run an authoritative host transition safely inside a Firestore transaction
  const runHostTransaction = useCallback(
    async (
      code: string,
      mutator: (current: FirestorePartyRoomDoc, nowMs: number) => Record<string, unknown> | null
    ) => {
      if (!authUser || hostActionInFlightRef.current) return;
      hostActionInFlightRef.current = true;
      const roomPath = `partyRooms/${code}`;
      const roomRef = doc(db, 'partyRooms', code);
      try {
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(roomRef);
          if (!snap.exists()) return;
          const current = snap.data() as FirestorePartyRoomDoc;
          if (current.status !== 'active' || current.hostId !== authUser.uid) return;
          const patch = mutator(current, Date.now());
          if (!patch) return;
          tx.update(roomRef, { ...patch, updatedAt: serverTimestamp() });
        });
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.UPDATE, roomPath);
        } catch (wrapped) {
          if (isPermissionDeniedError(error)) {
            setFatalError(wrapped as Error);
          }
        }
      } finally {
        hostActionInFlightRef.current = false;
      }
    },
    [authUser]
  );

  // Local 150ms UI ticker (smooth escalation bar locally + host-driven phase transitions)
  useEffect(() => {
    if (!activeRoomCode || !authUser) return;

    const timer = window.setInterval(() => {
      const current = roomDocRef.current;
      if (!current || current.status !== 'active') return;
      const now = Date.now();
      setUiNowMs(now);

      if (current.hostId !== authUser.uid || hostActionInFlightRef.current) {
        return;
      }

      if (current.phase === 'countdown' && current.countdownEndsAtMs && now >= current.countdownEndsAtMs) {
        const picked = pickRandomPartyPrompt(current.usedPromptKeys, current.roundNumber + 1);
        const fuseMs = rollFuseDurationMs(current.settings);
        void runHostTransaction(current.code, (latest, txNow) => {
          if (latest.phase !== 'countdown') return null;
          const res = applyLoadNextPrompt(latest, {
            hostUid: authUser.uid,
            roundPrompt: picked.roundPrompt,
            promptKey: picked.promptKey,
            fuseMs,
            nowMs: txNow,
          });
          return res.ok ? res.patch : null;
        });
        return;
      }

      if (current.phase === 'playing' && current.fuseEndsAtMs && now >= current.fuseEndsAtMs) {
        const roundPrompt = current.prompt
          ? hydratePromptByKey(current.prompt.key, current.roundNumber)
          : null;
        void runHostTransaction(current.code, (latest, txNow) => {
          if (latest.phase !== 'playing' || !latest.fuseEndsAtMs || txNow < latest.fuseEndsAtMs) {
            return null;
          }
          const res = applyFuseMeltdown(latest, {
            hostUid: authUser.uid,
            roundPrompt,
            nowMs: txNow,
          });
          return res.ok ? res.patch : null;
        });
        return;
      }

      if (current.phase === 'pop_freeze' && current.phaseEndsAtMs && now >= current.phaseEndsAtMs) {
        void runHostTransaction(current.code, (latest, txNow) => {
          if (latest.phase !== 'pop_freeze' || !latest.phaseEndsAtMs || txNow < latest.phaseEndsAtMs) {
            return null;
          }
          const res = applyAdvancePopFreeze(latest, {
            hostUid: authUser.uid,
            nowMs: txNow,
          });
          return res.ok ? res.patch : null;
        });
        return;
      }

      if (current.phase === 'prompt_swap' && current.phaseEndsAtMs && now >= current.phaseEndsAtMs) {
        const picked = pickRandomPartyPrompt(current.usedPromptKeys, current.roundNumber + 1);
        const fuseMs = rollFuseDurationMs(current.settings);
        void runHostTransaction(current.code, (latest, txNow) => {
          if (latest.phase !== 'prompt_swap' || !latest.phaseEndsAtMs || txNow < latest.phaseEndsAtMs) {
            return null;
          }
          const nextHolder =
            latest.promptSwapReason === 'rally' && latest.holderId
              ? latest.holderId
              : getNextAlivePlayerId(latest.players, latest.holderId);
          const res = applyLoadNextPrompt(latest, {
            hostUid: authUser.uid,
            roundPrompt: picked.roundPrompt,
            promptKey: picked.promptKey,
            fuseMs,
            nextHolderOverride: nextHolder,
            nowMs: txNow,
          });
          return res.ok ? res.patch : null;
        });
      }
    }, 150);

    return () => window.clearInterval(timer);
  }, [activeRoomCode, authUser, runHostTransaction]);

  // Host-side bot turn scheduler (single discrete write per bot turn — zero keystroke writes)
  useEffect(() => {
    const current = remoteRoomDoc;
    if (!current || !authUser || current.status !== 'active') return;
    if (current.hostId !== authUser.uid || current.phase !== 'playing') return;
    if (!current.holderId || !current.prompt || !current.fuseEndsAtMs) return;

    const holder = current.players.find((p) => p.id === current.holderId);
    if (!holder || !holder.isBot || holder.lives <= 0) return;

    const roundPrompt = hydratePromptByKey(current.prompt.key, current.roundNumber);
    if (!roundPrompt) return;

    const usedKeys = new Set(current.usedAnswers.map((a) => normalizeTeluguPhonetic(a)));
    const answer = pickBotAnswer(roundPrompt, usedKeys);
    const remainingMs = Math.max(700, current.fuseEndsAtMs - Date.now());
    const botPanics = !answer || (remainingMs < 2400 && Math.random() < 0.45);
    if (botPanics || !answer) return;

    const delayMs = Math.min(remainingMs * 0.65, 1600 + Math.random() * 1600);
    const expectedHolderId = holder.id;
    const expectedPassCount = current.passCountInPrompt;
    const expectedRound = current.roundNumber;

    const timer = window.setTimeout(() => {
      void runHostTransaction(current.code, (latest, txNow) => {
        if (
          latest.phase !== 'playing' ||
          latest.holderId !== expectedHolderId ||
          latest.passCountInPrompt !== expectedPassCount ||
          latest.roundNumber !== expectedRound
        ) {
          return null;
        }
        const turn = applyTurnSubmission(latest, {
          actorId: expectedHolderId,
          rawInput: answer,
          roundPrompt,
          nowMs: txNow,
        });
        return turn.accepted ? turn.patch : null;
      });
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    remoteRoomDoc?.code,
    remoteRoomDoc?.phase,
    remoteRoomDoc?.holderId,
    remoteRoomDoc?.passCountInPrompt,
    remoteRoomDoc?.roundNumber,
    remoteRoomDoc?.hostId,
    authUser,
    runHostTransaction,
  ]);

  const startLocalBotsMatch = useCallback(
    (msg: Extract<ClientToServerMessage, { type: 'room:quickplay' }>) => {
      localSessionRef.current?.dispose();
      const session = new LocalPartySession(handleLocalMessage);
      localSessionRef.current = session;
      setLocalPlayerId(session.playerId);
      setErrorMessage(null);
      session.startBotsMatch({
        playerName: msg.playerName,
        avatarId: msg.avatarId,
        maxPlayers: msg.maxPlayers,
        propTheme: msg.propTheme,
      });
    },
    [handleLocalMessage]
  );

  const createFirebaseRoom = useCallback(
    async (msg: Extract<ClientToServerMessage, { type: 'room:create' }>) => {
      if (!authUser || !authUser.emailVerified) {
        setErrorMessage('Sign in with Google first to host a live room.');
        return;
      }
      setErrorMessage(null);

      for (let attempt = 0; attempt < 5; attempt++) {
        const code = generateRoomCode(new Set());
        const roomPath = `partyRooms/${code}`;
        const roomRef = doc(db, 'partyRooms', code);
        try {
          const created = await runTransaction(db, async (tx) => {
            const snap = await tx.get(roomRef);
            if (snap.exists()) return false;
            const payload = buildInitialRoomDoc({
              code,
              hostUid: authUser.uid,
              playerName: msg.playerName,
              avatarId: msg.avatarId,
              settings: msg.settings,
              nowMs: Date.now(),
            });
            tx.set(roomRef, {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            return true;
          });
          if (created) {
            activeRoomCodeRef.current = code;
            setActiveRoomCode(code);
            return;
          }
        } catch (error) {
          try {
            handleFirestoreError(error, OperationType.CREATE, roomPath);
          } catch (wrapped) {
            if (isPermissionDeniedError(error)) {
              setFatalError(wrapped as Error);
              return;
            }
            setErrorMessage('Could not create live room. Please try again.');
            return;
          }
        }
      }
      setErrorMessage('Could not allocate a room code. Please retry.');
    },
    [authUser]
  );

  const joinFirebaseRoom = useCallback(
    async (msg: Extract<ClientToServerMessage, { type: 'room:join' }>) => {
      if (!authUser || !authUser.emailVerified) {
        setErrorMessage('Sign in with Google first to join a live room.');
        return;
      }
      const code = sanitizeRoomCode(msg.code);
      if (code.length !== 4) {
        setErrorMessage('Enter a valid 4-character room code.');
        return;
      }
      setErrorMessage(null);
      const roomPath = `partyRooms/${code}`;
      const roomRef = doc(db, 'partyRooms', code);

      try {
        let rejectReason: string | null = null;
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(roomRef);
          if (!snap.exists()) {
            rejectReason = `Room ${code} not found.`;
            return;
          }
          const current = snap.data() as FirestorePartyRoomDoc;
          if (current.memberUids.includes(authUser.uid) && current.status === 'active') {
            return;
          }
          const res = applyJoinRoom(current, {
            uid: authUser.uid,
            playerName: msg.playerName,
            avatarId: msg.avatarId,
            nowMs: Date.now(),
          });
          if (!res.ok) {
            rejectReason = res.error;
            return;
          }
          tx.update(roomRef, { ...res.patch, updatedAt: serverTimestamp() });
        });

        if (rejectReason) {
          setErrorMessage(rejectReason);
          return;
        }
        activeRoomCodeRef.current = code;
        setActiveRoomCode(code);
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.UPDATE, roomPath);
        } catch (wrapped) {
          if (isPermissionDeniedError(error)) {
            setFatalError(wrapped as Error);
            return;
          }
          setErrorMessage('Could not join room. Check the code and try again.');
        }
      }
    },
    [authUser]
  );

  const quickMatchFirebase = useCallback(
    async (msg: Extract<ClientToServerMessage, { type: 'room:quickplay' }>) => {
      if (!authUser || !authUser.emailVerified) {
        setErrorMessage('Sign in with Google first for Quick Match.');
        return;
      }
      setErrorMessage(null);

      try {
        const q = query(
          collection(db, 'partyRooms'),
          where('status', '==', 'active'),
          where('isPublic', '==', true),
          where('phase', '==', 'waiting'),
          limit(15)
        );
        const snap = await getDocs(q);
        const candidates: FirestorePartyRoomDoc[] = [];
        snap.forEach((d) => {
          const data = d.data() as FirestorePartyRoomDoc;
          if (data.players.length < data.settings.maxPlayers && !data.memberUids.includes(authUser.uid)) {
            candidates.push(data);
          }
        });
        candidates.sort((a, b) => {
          const aMatch = a.settings.maxPlayers === msg.maxPlayers ? 1 : 0;
          const bMatch = b.settings.maxPlayers === msg.maxPlayers ? 1 : 0;
          if (aMatch !== bMatch) return bMatch - aMatch;
          return (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0);
        });

        if (candidates.length > 0) {
          await joinFirebaseRoom({
            type: 'room:join',
            code: candidates[0].code,
            playerName: msg.playerName,
            avatarId: msg.avatarId,
          });
          return;
        }

        // No open public room found — create one automatically so friends can join or start with bots!
        await createFirebaseRoom({
          type: 'room:create',
          playerName: msg.playerName,
          avatarId: msg.avatarId,
          settings: {
            maxPlayers: msg.maxPlayers,
            isPrivate: false,
            propTheme: msg.propTheme,
            fillWithBots: true,
          },
        });
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.LIST, 'partyRooms');
        } catch (wrapped) {
          if (isPermissionDeniedError(error)) {
            setFatalError(wrapped as Error);
            return;
          }
          setErrorMessage('Quick Match failed. Please try again.');
        }
      }
    },
    [authUser, createFirebaseRoom, joinFirebaseRoom]
  );

  const leaveFirebaseRoom = useCallback(
    async (codeOverride?: string) => {
      const code = codeOverride ?? activeRoomCodeRef.current;
      activeRoomCodeRef.current = null;
      roomDocRef.current = null;
      setActiveRoomCode(null);
      setRemoteRoomDoc(null);
      setLocalTyping(null);
      setRejection(null);

      if (!code || !authUser) return;
      const roomPath = `partyRooms/${code}`;
      const roomRef = doc(db, 'partyRooms', code);
      try {
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(roomRef);
          if (!snap.exists()) return;
          const current = snap.data() as FirestorePartyRoomDoc;
          if (current.status !== 'active' || !current.memberUids.includes(authUser.uid)) return;
          const res = applyLeaveRoom(current, {
            uid: authUser.uid,
            nowMs: Date.now(),
          });
          if (!res.ok) return;
          tx.update(roomRef, { ...res.patch, updatedAt: serverTimestamp() });
        });
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.UPDATE, roomPath);
        } catch {
          // Non-fatal on leave
        }
      }
    },
    [authUser]
  );

  const submitFirebaseTurn = useCallback(
    async (rawText: string) => {
      const current = roomDocRef.current;
      if (!current || !authUser || current.phase !== 'playing' || !current.prompt) return;
      if (current.holderId !== authUser.uid) {
        setRejection({ key: Date.now(), reason: 'Wait for the spotlight!', isTrap: false });
        return;
      }

      const roundPrompt = hydratePromptByKey(current.prompt.key, current.roundNumber);
      if (!roundPrompt) return;

      // Validate locally FIRST so invalid/duplicate guesses never burn a Firestore write!
      const localCheck = applyTurnSubmission(current, {
        actorId: authUser.uid,
        rawInput: rawText,
        roundPrompt,
        nowMs: Date.now(),
      });
      if (!localCheck.accepted) {
        setRejection({
          key: Date.now(),
          reason: localCheck.reason,
          isTrap: localCheck.isTrap,
        });
        return;
      }

      setLocalTyping(null);
      const roomPath = `partyRooms/${current.code}`;
      const roomRef = doc(db, 'partyRooms', current.code);
      try {
        const txRejection = await runTransaction(db, async (tx) => {
          const snap = await tx.get(roomRef);
          if (!snap.exists()) return null;
          const latest = snap.data() as FirestorePartyRoomDoc;
          if (latest.status !== 'active' || latest.phase !== 'playing' || latest.holderId !== authUser.uid) {
            return null;
          }
          const latestPrompt = latest.prompt
            ? hydratePromptByKey(latest.prompt.key, latest.roundNumber)
            : null;
          if (!latestPrompt) return null;

          const turn = applyTurnSubmission(latest, {
            actorId: authUser.uid,
            rawInput: rawText,
            roundPrompt: latestPrompt,
            nowMs: Date.now(),
          });
          if (!turn.accepted) {
            return { reason: turn.reason, isTrap: turn.isTrap };
          }
          tx.update(roomRef, { ...turn.patch, updatedAt: serverTimestamp() });
          return null;
        });
        if (txRejection) {
          setRejection({ key: Date.now(), reason: txRejection.reason, isTrap: txRejection.isTrap });
        }
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.UPDATE, roomPath);
        } catch (wrapped) {
          if (isPermissionDeniedError(error)) {
            setFatalError(wrapped as Error);
          } else {
            setErrorMessage('Could not submit answer. Check your connection.');
          }
        }
      }
    },
    [authUser]
  );

  const refreshPublicRooms = useCallback(async () => {
    if (!authUser || !authUser.emailVerified) return;
    try {
      const q = query(
        collection(db, 'partyRooms'),
        where('status', '==', 'active'),
        where('isPublic', '==', true),
        where('phase', '==', 'waiting'),
        limit(20)
      );
      const snap = await getDocs(q);
      const docs: FirestorePartyRoomDoc[] = [];
      snap.forEach((d) => docs.push(d.data() as FirestorePartyRoomDoc));
      docs.sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0));
      setPublicRooms(docs.map(toPublicRoomSummary));
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, 'partyRooms');
      } catch (wrapped) {
        if (isPermissionDeniedError(error)) {
          setFatalError(wrapped as Error);
        }
      }
    }
  }, [authUser]);

  const send = useCallback(
    (msg: ClientToServerMessage) => {
      // Local Play vs Bots session takes priority when active
      if (localSessionRef.current) {
        if (msg.type === 'room:leave') {
          localSessionRef.current.dispose();
          localSessionRef.current = null;
          setLocalRoomState(null);
          return;
        }
        if (
          msg.type === 'game:typing' ||
          msg.type === 'game:submit' ||
          msg.type === 'game:play-again'
        ) {
          localSessionRef.current.handleClientMessage(msg);
          return;
        }
      }

      // Play vs Bots ALWAYS runs locally & instantaneously without requiring login or network
      if (msg.type === 'room:quickplay' && msg.soloWithBots) {
        startLocalBotsMatch(msg);
        return;
      }

      switch (msg.type) {
        case 'room:create':
          void createFirebaseRoom(msg);
          break;
        case 'room:join':
          void joinFirebaseRoom(msg);
          break;
        case 'room:quickplay':
          void quickMatchFirebase(msg);
          break;
        case 'room:leave':
          void leaveFirebaseRoom();
          break;
        case 'rooms:list':
          void refreshPublicRooms();
          break;
        case 'game:typing':
          // Keep typing preview strictly local in Firebase live rooms — ZERO keystroke writes!
          if (authUser) {
            setLocalTyping({ playerId: authUser.uid, text: msg.text.slice(0, 40) });
          }
          break;
        case 'game:submit':
          void submitFirebaseTurn(msg.text);
          break;
        case 'room:add-bot': {
          const code = activeRoomCodeRef.current;
          if (!code || !authUser) return;
          void runHostTransaction(code, (latest, txNow) => {
            const res = applyAddBot(latest, { hostUid: authUser.uid, nowMs: txNow });
            return res.ok ? res.patch : null;
          });
          break;
        }
        case 'room:remove-bot': {
          const code = activeRoomCodeRef.current;
          if (!code || !authUser) return;
          void runHostTransaction(code, (latest, txNow) => {
            const res = applyRemoveBot(latest, {
              hostUid: authUser.uid,
              botId: msg.botId,
              nowMs: txNow,
            });
            return res.ok ? res.patch : null;
          });
          break;
        }
        case 'game:start':
        case 'game:play-again': {
          const code = activeRoomCodeRef.current;
          if (!code || !authUser) return;
          void runHostTransaction(code, (latest, txNow) => {
            const res = applyStartOrRematch(latest, { hostUid: authUser.uid, nowMs: txNow });
            return res.ok ? res.patch : null;
          });
          break;
        }
      }
    },
    [
      authUser,
      createFirebaseRoom,
      joinFirebaseRoom,
      leaveFirebaseRoom,
      quickMatchFirebase,
      refreshPublicRooms,
      runHostTransaction,
      startLocalBotsMatch,
      submitFirebaseTurn,
    ]
  );

  const handleSignIn = useCallback(async () => {
    setSigningIn(true);
    setErrorMessage(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!message.includes('popup-closed-by-user')) {
        setErrorMessage('Google sign-in was blocked or cancelled. Please allow popups and try again.');
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    if (activeRoomCodeRef.current) {
      await leaveFirebaseRoom(activeRoomCodeRef.current);
    }
    try {
      await signOutFirebase();
    } catch {
      // ignore
    }
  }, [leaveFirebaseRoom]);

  const clearRoomState = useCallback(() => {
    localSessionRef.current?.dispose();
    localSessionRef.current = null;
    setLocalRoomState(null);
    setActiveRoomCode(null);
    activeRoomCodeRef.current = null;
    setRemoteRoomDoc(null);
    roomDocRef.current = null;
    setLocalTyping(null);
    setRejection(null);
    setErrorMessage(null);
  }, []);

  const roomState: PartyRoomState | null = useMemo(() => {
    if (localRoomState) return localRoomState;
    if (remoteRoomDoc) {
      return toClientRoomState(remoteRoomDoc, uiNowMs, localTyping);
    }
    return null;
  }, [localRoomState, remoteRoomDoc, uiNowMs, localTyping]);

  const myPlayerId = localRoomState ? localPlayerId : authUser?.uid ?? null;

  return {
    connected,
    transport,
    authReady,
    authUser: authUser
      ? {
          uid: authUser.uid,
          displayName: authUser.displayName,
          photoURL: authUser.photoURL,
        }
      : null,
    signingIn,
    signIn: handleSignIn,
    signOut: handleSignOut,
    myPlayerId,
    roomState,
    publicRooms,
    errorMessage,
    rejection,
    send,
    clearRoomState,
    clearError: () => setErrorMessage(null),
  };
}
