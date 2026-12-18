import { STUDIO_BOT_PROFILES } from '../data/boxOfficeAvatars';
import { RoundPrompt } from '../types/game';
import {
  BoxOfficeAvatarId,
  PartyPassEvent,
  PartyPlayer,
  PartyPopEvent,
  PartyPromptSnapshot,
  PartyRoomPhase,
  PartyRoomState,
  PartySettings,
  PublicRoomSummary,
} from '../types/party';
import {
  COUNTDOWN_MS,
  POP_FREEZE_MS,
  PROMPT_SWAP_MS,
  RALLY_SWAP_MS,
  clampPartySettings,
  computeEscalationLevel,
  computePromptPassCap,
  createPartyPlayer,
  getNextAlivePlayerId,
  processTurnSubmission,
  resolveFuseMeltdown,
  sanitizePlayerName,
} from './partyEngine';
import { normalizeTeluguPhonetic } from './phonetic';

export interface FirestorePartyPromptSnapshot extends PartyPromptSnapshot {
  key: string;
}

export type FirestoreRoomStatus = 'active' | 'closed';

export interface FirestorePartyRoomDoc {
  code: string;
  creatorId: string;
  hostId: string;
  status: FirestoreRoomStatus;
  isPublic: boolean;
  memberUids: string[];
  phase: PartyRoomPhase;
  settings: PartySettings;
  players: PartyPlayer[];
  prompt: FirestorePartyPromptSnapshot | null;
  usedAnswers: string[];
  usedPromptKeys: string[];
  holderId: string | null;
  holderSinceMs: number | null;
  fuseEndsAtMs: number | null;
  phaseEndsAtMs: number | null;
  countdownEndsAtMs: number | null;
  passCountInPrompt: number;
  promptPassCap: number;
  promptSwapReason: 'rally' | 'meltdown' | null;
  roundNumber: number;
  matchNumber: number;
  winnerId: string | null;
  lastPass: PartyPassEvent | null;
  lastPop: PartyPopEvent | null;
  calloutSeq: number;
  passSeq: number;
  popSeq: number;
  updatedAtMs: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

const MAX_USED_PROMPT_KEYS = 50;

/**
 * Strips `undefined` keys recursively so Firestore never rejects payloads with undefined fields.
 */
export function sanitizePlayerForFirestore(player: PartyPlayer): PartyPlayer {
  const clean: PartyPlayer = {
    id: player.id,
    name: sanitizePlayerName(player.name),
    avatarId: player.avatarId,
    seatIndex: Math.max(0, Math.min(7, Math.round(player.seatIndex))),
    lives: Math.max(0, Math.min(5, Math.round(player.lives))),
    isBot: Boolean(player.isBot),
    connected: Boolean(player.connected),
    isHost: Boolean(player.isHost),
    meterTotal: Math.max(0, Math.min(1200, Math.round(player.meterTotal))),
    meterSegs: player.meterSegs.slice(0, 16).map((seg) => ({
      tier: seg.tier,
      amount: Math.max(0, Math.min(1200, Math.round(seg.amount))),
    })),
    liveTyping: '',
    stats: {
      passes: Math.max(0, Math.min(10000, Math.round(player.stats.passes))),
      rarePasses: Math.max(0, Math.min(10000, Math.round(player.stats.rarePasses))),
      popsTaken: Math.max(0, Math.min(10000, Math.round(player.stats.popsTaken))),
    },
  };

  if (player.lastCallout && player.lastCallout.text.trim().length > 0) {
    clean.lastCallout = {
      id: Math.max(0, Math.min(100000, Math.round(player.lastCallout.id))),
      text: player.lastCallout.text.slice(0, 160),
      kind: player.lastCallout.kind,
      ...(player.lastCallout.tier ? { tier: player.lastCallout.tier } : {}),
    };
  }

  return clean;
}

function clonePlayers(players: PartyPlayer[]): PartyPlayer[] {
  return players.map((p) =>
    sanitizePlayerForFirestore({
      ...p,
      meterSegs: p.meterSegs.map((s) => ({ ...s })),
      stats: { ...p.stats },
      ...(p.lastCallout ? { lastCallout: { ...p.lastCallout } } : {}),
    })
  );
}

function findFreeSeatIndex(players: PartyPlayer[], maxPlayers: number): number {
  const taken = new Set(players.map((p) => p.seatIndex));
  for (let i = 0; i < maxPlayers; i++) {
    if (!taken.has(i)) return i;
  }
  return Math.min(7, players.length);
}

function createNextStudioBot(
  existingPlayers: PartyPlayer[],
  settings: PartySettings,
  seqSeed: number
): PartyPlayer {
  const usedNames = new Set(existingPlayers.map((p) => p.name));
  const usedIds = new Set(existingPlayers.map((p) => p.id));
  const seatIndex = findFreeSeatIndex(existingPlayers, settings.maxPlayers);
  const profile =
    STUDIO_BOT_PROFILES.find((bp) => !usedNames.has(bp.name)) ??
    STUDIO_BOT_PROFILES[seatIndex % STUDIO_BOT_PROFILES.length];
  const baseName = usedNames.has(profile.name) ? `Bot ${seatIndex + 1} [BOT]` : profile.name;
  let botId = `bot_${seatIndex}_${seqSeed}`;
  let suffix = 1;
  while (usedIds.has(botId)) {
    botId = `bot_${seatIndex}_${seqSeed}_${suffix++}`;
  }
  return sanitizePlayerForFirestore(
    createPartyPlayer({
      id: botId,
      name: baseName,
      avatarId: profile.avatarId,
      seatIndex,
      startingLives: settings.startingLives,
      isBot: true,
      isHost: false,
    })
  );
}

export function buildInitialRoomDoc(params: {
  code: string;
  hostUid: string;
  playerName: string;
  avatarId: BoxOfficeAvatarId;
  settings?: Partial<PartySettings>;
  nowMs: number;
}): Omit<FirestorePartyRoomDoc, 'createdAt' | 'updatedAt'> {
  const settings = clampPartySettings(params.settings);
  const hostPlayer = sanitizePlayerForFirestore(
    createPartyPlayer({
      id: params.hostUid,
      name: sanitizePlayerName(params.playerName),
      avatarId: params.avatarId,
      seatIndex: 0,
      startingLives: settings.startingLives,
      isBot: false,
      isHost: true,
    })
  );

  return {
    code: params.code,
    creatorId: params.hostUid,
    hostId: params.hostUid,
    status: 'active',
    isPublic: !settings.isPrivate,
    memberUids: [params.hostUid],
    phase: 'waiting',
    settings,
    players: [hostPlayer],
    prompt: null,
    usedAnswers: [],
    usedPromptKeys: [],
    holderId: null,
    holderSinceMs: null,
    fuseEndsAtMs: null,
    phaseEndsAtMs: null,
    countdownEndsAtMs: null,
    passCountInPrompt: 0,
    promptPassCap: computePromptPassCap(settings.maxPlayers),
    promptSwapReason: null,
    roundNumber: 0,
    matchNumber: 1,
    winnerId: null,
    lastPass: null,
    lastPop: null,
    calloutSeq: 1,
    passSeq: 0,
    popSeq: 0,
    updatedAtMs: params.nowMs,
  };
}

export type RoomMutationResult<T> =
  | { ok: true; patch: T }
  | { ok: false; error: string };

export function applyJoinRoom(
  doc: FirestorePartyRoomDoc,
  params: { uid: string; playerName: string; avatarId: BoxOfficeAvatarId; nowMs: number }
): RoomMutationResult<{
  memberUids: string[];
  players: PartyPlayer[];
  promptPassCap: number;
  updatedAtMs: number;
}> {
  if (doc.status !== 'active') {
    return { ok: false, error: 'This room has already closed.' };
  }
  if (doc.memberUids.includes(params.uid)) {
    return {
      ok: true,
      patch: {
        memberUids: doc.memberUids,
        players: doc.players,
        promptPassCap: doc.promptPassCap,
        updatedAtMs: params.nowMs,
      },
    };
  }
  if (doc.phase !== 'waiting') {
    return { ok: false, error: 'Show already started — wait for the next lobby.' };
  }
  if (doc.players.length >= doc.settings.maxPlayers) {
    return { ok: false, error: 'Room is full.' };
  }

  const players = clonePlayers(doc.players);
  const seatIndex = findFreeSeatIndex(players, doc.settings.maxPlayers);
  const joined = sanitizePlayerForFirestore(
    createPartyPlayer({
      id: params.uid,
      name: sanitizePlayerName(params.playerName),
      avatarId: params.avatarId,
      seatIndex,
      startingLives: doc.settings.startingLives,
      isBot: false,
      isHost: false,
    })
  );
  players.push(joined);

  return {
    ok: true,
    patch: {
      memberUids: [...doc.memberUids, params.uid],
      players,
      promptPassCap: computePromptPassCap(players.length),
      updatedAtMs: params.nowMs,
    },
  };
}

export function applyLeaveRoom(
  doc: FirestorePartyRoomDoc,
  params: { uid: string; nowMs: number }
): RoomMutationResult<{
  memberUids: string[];
  players: PartyPlayer[];
  hostId: string;
  status: FirestoreRoomStatus;
  isPublic: boolean;
  phase: PartyRoomPhase;
  holderId: string | null;
  holderSinceMs: number | null;
  fuseEndsAtMs: number | null;
  phaseEndsAtMs: number | null;
  winnerId: string | null;
  promptPassCap: number;
  updatedAtMs: number;
}> {
  if (!doc.memberUids.includes(params.uid)) {
    return { ok: false, error: 'Not seated in this room.' };
  }

  const nextMemberUids = doc.memberUids.filter((id) => id !== params.uid);
  let players = clonePlayers(doc.players);

  // If the last human leaves, close the room permanently while keeping players non-empty
  if (nextMemberUids.length === 0) {
    players = players.map((p) =>
      p.id === params.uid ? { ...p, connected: false, isHost: false } : p
    );
    return {
      ok: true,
      patch: {
        memberUids: [],
        players,
        hostId: doc.hostId,
        status: 'closed',
        isPublic: false,
        phase: doc.phase,
        holderId: doc.holderId,
        holderSinceMs: doc.holderSinceMs,
        fuseEndsAtMs: doc.fuseEndsAtMs,
        phaseEndsAtMs: doc.phaseEndsAtMs,
        winnerId: doc.winnerId,
        promptPassCap: doc.promptPassCap,
        updatedAtMs: params.nowMs,
      },
    };
  }

  const nextHostId = doc.hostId === params.uid ? nextMemberUids[0] : doc.hostId;

  if (doc.phase === 'waiting') {
    players = players
      .filter((p) => p.id !== params.uid)
      .map((p) => ({ ...p, isHost: p.id === nextHostId }));
  } else {
    players = players.map((p) => {
      if (p.id === params.uid) {
        return { ...p, connected: false, lives: 0, isHost: false };
      }
      return { ...p, isHost: p.id === nextHostId };
    });
  }

  let phase = doc.phase;
  let holderId = doc.holderId;
  let holderSinceMs = doc.holderSinceMs;
  let fuseEndsAtMs = doc.fuseEndsAtMs;
  let phaseEndsAtMs = doc.phaseEndsAtMs;
  let winnerId = doc.winnerId;

  if (phase === 'playing' || phase === 'pop_freeze' || phase === 'prompt_swap') {
    const alive = players.filter((p) => p.lives > 0);
    if (alive.length <= 1) {
      phase = 'ended';
      winnerId = alive[0]?.id ?? null;
      holderId = null;
      holderSinceMs = null;
      fuseEndsAtMs = null;
      phaseEndsAtMs = null;
    } else if (phase === 'playing' && holderId === params.uid) {
      holderId = getNextAlivePlayerId(players, params.uid);
      holderSinceMs = params.nowMs;
      const rem = fuseEndsAtMs ? Math.max(doc.settings.minTurnMs, fuseEndsAtMs - params.nowMs) : doc.settings.minTurnMs;
      fuseEndsAtMs = params.nowMs + rem;
    }
  }

  return {
    ok: true,
    patch: {
      memberUids: nextMemberUids,
      players,
      hostId: nextHostId,
      status: 'active',
      isPublic: !doc.settings.isPrivate,
      phase,
      holderId,
      holderSinceMs,
      fuseEndsAtMs,
      phaseEndsAtMs,
      winnerId,
      promptPassCap: computePromptPassCap(players.filter((p) => p.lives > 0).length || players.length),
      updatedAtMs: params.nowMs,
    },
  };
}

export function applyAddBot(
  doc: FirestorePartyRoomDoc,
  params: { hostUid: string; nowMs: number }
): RoomMutationResult<{
  players: PartyPlayer[];
  promptPassCap: number;
  updatedAtMs: number;
}> {
  if (doc.hostId !== params.hostUid) {
    return { ok: false, error: 'Only the host can add bots.' };
  }
  if (doc.phase !== 'waiting') {
    return { ok: false, error: 'Bots can only be added in the waiting lobby.' };
  }
  if (doc.players.length >= doc.settings.maxPlayers) {
    return { ok: false, error: 'All seats are filled.' };
  }
  const players = clonePlayers(doc.players);
  players.push(createNextStudioBot(players, doc.settings, params.nowMs % 10000));
  return {
    ok: true,
    patch: {
      players,
      promptPassCap: computePromptPassCap(players.length),
      updatedAtMs: params.nowMs,
    },
  };
}

export function applyRemoveBot(
  doc: FirestorePartyRoomDoc,
  params: { hostUid: string; botId: string; nowMs: number }
): RoomMutationResult<{
  players: PartyPlayer[];
  promptPassCap: number;
  updatedAtMs: number;
}> {
  if (doc.hostId !== params.hostUid) {
    return { ok: false, error: 'Only the host can remove bots.' };
  }
  if (doc.phase !== 'waiting') {
    return { ok: false, error: 'Bots can only be removed in the waiting lobby.' };
  }
  const players = clonePlayers(doc.players).filter((p) => !(p.isBot && p.id === params.botId));
  return {
    ok: true,
    patch: {
      players,
      promptPassCap: computePromptPassCap(players.length),
      updatedAtMs: params.nowMs,
    },
  };
}

export function applyStartOrRematch(
  doc: FirestorePartyRoomDoc,
  params: { hostUid: string; nowMs: number }
): RoomMutationResult<{
  phase: 'countdown';
  players: PartyPlayer[];
  prompt: null;
  usedAnswers: string[];
  usedPromptKeys: string[];
  holderId: null;
  holderSinceMs: null;
  fuseEndsAtMs: null;
  phaseEndsAtMs: number;
  countdownEndsAtMs: number;
  passCountInPrompt: number;
  promptPassCap: number;
  promptSwapReason: null;
  roundNumber: number;
  matchNumber: number;
  winnerId: null;
  lastPass: null;
  lastPop: null;
  calloutSeq: number;
  passSeq: number;
  popSeq: number;
  updatedAtMs: number;
}> {
  if (doc.hostId !== params.hostUid) {
    return { ok: false, error: 'Only the host can start the show.' };
  }
  if (doc.phase !== 'waiting' && doc.phase !== 'ended') {
    return { ok: false, error: 'Match is already in progress.' };
  }

  const players: PartyPlayer[] = clonePlayers(doc.players).map(
    (p): PartyPlayer => ({
      ...p,
      lives: doc.settings.startingLives,
      meterTotal: 0,
      meterSegs: [],
      liveTyping: '',
      lastCallout: undefined,
      stats: { passes: 0, rarePasses: 0, popsTaken: 0 },
    })
  );

  // Ensure at least 2 players are seated when starting from waiting lobby
  if (doc.phase === 'waiting') {
    const targetCount = doc.settings.fillWithBots
      ? doc.settings.maxPlayers
      : Math.max(2, players.length);
    let botSeq = 1;
    while (players.length < targetCount && players.length < doc.settings.maxPlayers) {
      players.push(createNextStudioBot(players, doc.settings, (params.nowMs + botSeq++) % 10000));
    }
  }

  const cleanPlayers = players.map(sanitizePlayerForFirestore);
  const nextMatchNumber = doc.phase === 'ended' ? doc.matchNumber + 1 : doc.matchNumber;

  return {
    ok: true,
    patch: {
      phase: 'countdown',
      players: cleanPlayers,
      prompt: null,
      usedAnswers: [],
      usedPromptKeys: doc.usedPromptKeys.slice(-MAX_USED_PROMPT_KEYS),
      holderId: null,
      holderSinceMs: null,
      fuseEndsAtMs: null,
      phaseEndsAtMs: params.nowMs + COUNTDOWN_MS,
      countdownEndsAtMs: params.nowMs + COUNTDOWN_MS,
      passCountInPrompt: 0,
      promptPassCap: computePromptPassCap(cleanPlayers.length),
      promptSwapReason: null,
      roundNumber: 0,
      matchNumber: nextMatchNumber,
      winnerId: null,
      lastPass: null,
      lastPop: null,
      calloutSeq: Math.min(99000, doc.calloutSeq + 1),
      passSeq: doc.passSeq,
      popSeq: doc.popSeq,
      updatedAtMs: params.nowMs,
    },
  };
}

export function applyLoadNextPrompt(
  doc: FirestorePartyRoomDoc,
  params: {
    hostUid: string;
    roundPrompt: RoundPrompt;
    promptKey: string;
    fuseMs: number;
    nextHolderOverride?: string | null;
    nowMs: number;
  }
): RoomMutationResult<{
  phase: 'playing';
  players: PartyPlayer[];
  prompt: FirestorePartyPromptSnapshot;
  usedAnswers: string[];
  usedPromptKeys: string[];
  holderId: string | null;
  holderSinceMs: number;
  fuseEndsAtMs: number;
  phaseEndsAtMs: null;
  countdownEndsAtMs: null;
  passCountInPrompt: number;
  promptPassCap: number;
  promptSwapReason: null;
  roundNumber: number;
  updatedAtMs: number;
}> {
  if (doc.hostId !== params.hostUid) {
    return { ok: false, error: 'Only host can load the next prompt.' };
  }
  if (doc.phase !== 'countdown' && doc.phase !== 'prompt_swap') {
    return { ok: false, error: 'Not ready for next prompt.' };
  }

  const players = clonePlayers(doc.players);
  const holderId =
    params.nextHolderOverride &&
    players.some((p) => p.id === params.nextHolderOverride && p.lives > 0)
      ? params.nextHolderOverride
      : getNextAlivePlayerId(players, null);
  const aliveCount = players.filter((p) => p.lives > 0).length;
  const nextUsedKeys = [...doc.usedPromptKeys, params.promptKey].slice(-MAX_USED_PROMPT_KEYS);

  return {
    ok: true,
    patch: {
      phase: 'playing',
      players,
      prompt: {
        id: params.roundPrompt.id.slice(0, 100),
        key: params.promptKey.slice(0, 80),
        category: params.roundPrompt.category.slice(0, 60),
        shortLabel: params.roundPrompt.shortLabel.slice(0, 80),
        prompt: params.roundPrompt.prompt.slice(0, 240),
        poolSize: params.roundPrompt.answers.length,
      },
      usedAnswers: [],
      usedPromptKeys: nextUsedKeys,
      holderId,
      holderSinceMs: params.nowMs,
      fuseEndsAtMs: params.nowMs + params.fuseMs,
      phaseEndsAtMs: null,
      countdownEndsAtMs: null,
      passCountInPrompt: 0,
      promptPassCap: computePromptPassCap(aliveCount, params.roundPrompt.answers.length),
      promptSwapReason: null,
      roundNumber: doc.roundNumber + 1,
      updatedAtMs: params.nowMs,
    },
  };
}

export type TurnMutationResult =
  | {
      accepted: true;
      patch: {
        phase: 'playing' | 'prompt_swap';
        players: PartyPlayer[];
        usedAnswers: string[];
        holderId: string | null;
        holderSinceMs: number;
        fuseEndsAtMs: number | null;
        phaseEndsAtMs: number | null;
        passCountInPrompt: number;
        promptSwapReason: 'rally' | null;
        lastPass: PartyPassEvent;
        calloutSeq: number;
        passSeq: number;
        updatedAtMs: number;
      };
    }
  | {
      accepted: false;
      reason: string;
      isTrap: boolean;
    };

export function applyTurnSubmission(
  doc: FirestorePartyRoomDoc,
  params: {
    actorId: string;
    rawInput: string;
    roundPrompt: RoundPrompt;
    nowMs: number;
  }
): TurnMutationResult {
  if (doc.phase !== 'playing' || !doc.fuseEndsAtMs) {
    return { accepted: false, reason: 'Round is not active.', isTrap: false };
  }

  const players = clonePlayers(doc.players);
  const usedCanonicalKeys = new Set(doc.usedAnswers.map((a) => normalizeTeluguPhonetic(a)));
  const remainingFuseMs = Math.max(0, doc.fuseEndsAtMs - params.nowMs);

  const res = processTurnSubmission({
    playerId: params.actorId,
    rawInput: params.rawInput,
    prompt: params.roundPrompt,
    usedCanonicalKeys,
    players,
    holderId: doc.holderId,
    remainingFuseMs,
    passCountInPrompt: doc.passCountInPrompt,
    settings: doc.settings,
  });

  if (!res.accepted || !res.movieTitle || !res.tier) {
    return {
      accepted: false,
      reason: res.reason ?? 'Not valid for this prompt.',
      isTrap: Boolean(res.isTrap),
    };
  }

  const nextCalloutSeq = Math.min(100000, doc.calloutSeq + 1);
  const nextPassSeq = Math.min(100000, doc.passSeq + 1);
  const actor = players.find((p) => p.id === params.actorId);
  if (actor) {
    actor.lastCallout = {
      id: nextCalloutSeq,
      text: res.gainedLife ? `${res.movieTitle} · +1 TICKET!` : res.movieTitle,
      tier: res.tier,
      kind: res.gainedLife ? 'gain-life' : 'pass',
    };
  }

  const lastPass: PartyPassEvent = {
    seq: nextPassSeq,
    fromPlayerId: params.actorId,
    toPlayerId: res.nextHolderId ?? params.actorId,
    movieTitle: res.movieTitle.slice(0, 120),
    ...(typeof res.year === 'number' && Number.isFinite(res.year) ? { year: Math.round(res.year) } : {}),
    tier: res.tier,
    meterGain: Math.round(res.meterGain ?? 120),
    gainedLife: Boolean(res.gainedLife),
    spinDir: nextPassSeq % 2 === 0 ? 1 : -1,
  };

  const cleanPlayers = players.map(sanitizePlayerForFirestore);
  const nextUsedAnswers = [...doc.usedAnswers, res.movieTitle.slice(0, 120)].slice(0, 60);

  if (res.promptCompleted) {
    return {
      accepted: true,
      patch: {
        phase: 'prompt_swap',
        players: cleanPlayers,
        usedAnswers: nextUsedAnswers,
        holderId: res.nextHolderId ?? null,
        holderSinceMs: params.nowMs,
        fuseEndsAtMs: null,
        phaseEndsAtMs: params.nowMs + RALLY_SWAP_MS,
        passCountInPrompt: doc.passCountInPrompt + 1,
        promptSwapReason: 'rally',
        lastPass,
        calloutSeq: nextCalloutSeq,
        passSeq: nextPassSeq,
        updatedAtMs: params.nowMs,
      },
    };
  }

  return {
    accepted: true,
    patch: {
      phase: 'playing',
      players: cleanPlayers,
      usedAnswers: nextUsedAnswers,
      holderId: res.nextHolderId ?? null,
      holderSinceMs: params.nowMs,
      fuseEndsAtMs: params.nowMs + (res.nextFuseMs ?? doc.settings.minTurnMs),
      phaseEndsAtMs: null,
      passCountInPrompt: doc.passCountInPrompt + 1,
      promptSwapReason: null,
      lastPass,
      calloutSeq: nextCalloutSeq,
      passSeq: nextPassSeq,
      updatedAtMs: params.nowMs,
    },
  };
}

export function applyFuseMeltdown(
  doc: FirestorePartyRoomDoc,
  params: { hostUid: string; roundPrompt: RoundPrompt | null; nowMs: number }
): RoomMutationResult<{
  phase: 'pop_freeze';
  players: PartyPlayer[];
  fuseEndsAtMs: null;
  phaseEndsAtMs: number;
  promptSwapReason: 'meltdown';
  lastPop: PartyPopEvent;
  calloutSeq: number;
  popSeq: number;
  updatedAtMs: number;
}> {
  if (doc.hostId !== params.hostUid) {
    return { ok: false, error: 'Only host can resolve meltdown.' };
  }
  if (doc.phase !== 'playing' || !doc.holderId) {
    return { ok: false, error: 'No active fuse to melt.' };
  }

  const players = clonePlayers(doc.players);
  const outcome = resolveFuseMeltdown(players, doc.holderId);
  if (!outcome) {
    return { ok: false, error: 'Could not resolve victim.' };
  }

  const nextCalloutSeq = Math.min(100000, doc.calloutSeq + 1);
  const nextPopSeq = Math.min(100000, doc.popSeq + 1);
  const victim = players.find((p) => p.id === outcome.victimId);
  if (victim) {
    victim.lastCallout = {
      id: nextCalloutSeq,
      text: outcome.eliminated ? 'PACK UP!' : 'ASSAM!',
      kind: 'pop',
    };
  }

  const usedKeys = new Set(doc.usedAnswers.map((a) => normalizeTeluguPhonetic(a)));
  const sampleAnswers = (params.roundPrompt?.answers ?? [])
    .filter((a) => !usedKeys.has(normalizeTeluguPhonetic(a.canonical)))
    .slice(0, 3)
    .map((a) => a.canonical.slice(0, 120));

  return {
    ok: true,
    patch: {
      phase: 'pop_freeze',
      players: players.map(sanitizePlayerForFirestore),
      fuseEndsAtMs: null,
      phaseEndsAtMs: params.nowMs + POP_FREEZE_MS,
      promptSwapReason: 'meltdown',
      lastPop: {
        seq: nextPopSeq,
        victimId: outcome.victimId,
        eliminated: outcome.eliminated,
        propTheme: doc.settings.propTheme,
        remainingLives: outcome.remainingLives,
        sampleAnswers,
      },
      calloutSeq: nextCalloutSeq,
      popSeq: nextPopSeq,
      updatedAtMs: params.nowMs,
    },
  };
}

export function applyAdvancePopFreeze(
  doc: FirestorePartyRoomDoc,
  params: { hostUid: string; nowMs: number }
): RoomMutationResult<{
  phase: 'ended' | 'prompt_swap';
  winnerId: string | null;
  phaseEndsAtMs: number | null;
  promptSwapReason: 'meltdown' | null;
  updatedAtMs: number;
}> {
  if (doc.hostId !== params.hostUid) {
    return { ok: false, error: 'Only host can advance pop freeze.' };
  }
  if (doc.phase !== 'pop_freeze') {
    return { ok: false, error: 'Room is not in pop_freeze.' };
  }
  const alive = doc.players.filter((p) => p.lives > 0);
  if (alive.length <= 1) {
    return {
      ok: true,
      patch: {
        phase: 'ended',
        winnerId: alive[0]?.id ?? null,
        phaseEndsAtMs: null,
        promptSwapReason: null,
        updatedAtMs: params.nowMs,
      },
    };
  }
  return {
    ok: true,
    patch: {
      phase: 'prompt_swap',
      winnerId: null,
      phaseEndsAtMs: params.nowMs + PROMPT_SWAP_MS,
      promptSwapReason: 'meltdown',
      updatedAtMs: params.nowMs,
    },
  };
}

/**
 * Projects a Firestore room document into the UI's PartyRoomState,
 * computing smooth local escalationLevel without requiring Firestore timer ticks.
 */
export function toClientRoomState(
  doc: FirestorePartyRoomDoc,
  nowMs: number = Date.now(),
  localTyping?: { playerId: string; text: string } | null
): PartyRoomState {
  let escalationLevel: 0 | 1 | 2 | 3 | 4 | 5 = 0;
  if (doc.phase === 'pop_freeze') {
    escalationLevel = 5;
  } else if (doc.phase === 'playing' && doc.holderSinceMs && doc.fuseEndsAtMs) {
    const heldMs = Math.max(0, nowMs - doc.holderSinceMs);
    const remMs = Math.max(0, doc.fuseEndsAtMs - nowMs);
    escalationLevel = computeEscalationLevel(heldMs, remMs);
  }

  const players = doc.players.map((p) =>
    localTyping && localTyping.playerId === p.id
      ? { ...p, liveTyping: localTyping.text.slice(0, 40) }
      : p
  );

  return {
    code: doc.code,
    phase: doc.phase,
    settings: doc.settings,
    players,
    prompt: doc.prompt
      ? {
          id: doc.prompt.id,
          category: doc.prompt.category,
          shortLabel: doc.prompt.shortLabel,
          prompt: doc.prompt.prompt,
          poolSize: doc.prompt.poolSize,
        }
      : null,
    usedAnswers: doc.usedAnswers,
    holderId: doc.holderId,
    holderSinceMs: doc.holderSinceMs,
    phaseEndsAtMs: doc.phaseEndsAtMs,
    countdownEndsAtMs: doc.countdownEndsAtMs,
    escalationLevel,
    passCountInPrompt: doc.passCountInPrompt,
    promptPassCap: doc.promptPassCap,
    promptSwapReason: doc.promptSwapReason,
    roundNumber: doc.roundNumber,
    winnerId: doc.winnerId,
    lastPass: doc.lastPass,
    lastPop: doc.lastPop,
    serverNowMs: nowMs,
  };
}

export function toPublicRoomSummary(doc: FirestorePartyRoomDoc): PublicRoomSummary {
  const host = doc.players.find((p) => p.id === doc.hostId) ?? doc.players[0];
  return {
    code: doc.code,
    hostName: host?.name ?? 'Host',
    playerCount: doc.players.length,
    maxPlayers: doc.settings.maxPlayers,
    phase: doc.phase,
    propTheme: doc.settings.propTheme,
  };
}
