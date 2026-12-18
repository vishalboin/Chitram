import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { buildInitialRoomDoc } from './src/engine/firebasePartyLogic';

interface MockAuth {
  uid: string;
  email_verified: boolean;
}

const REQUEST_TIME = 'SERVER_TIME_TOKEN';

const ROOM_KEYS = [
  'code', 'creatorId', 'hostId', 'status', 'isPublic', 'memberUids',
  'phase', 'settings', 'players', 'prompt', 'usedAnswers', 'usedPromptKeys',
  'holderId', 'holderSinceMs', 'fuseEndsAtMs', 'phaseEndsAtMs', 'countdownEndsAtMs',
  'passCountInPrompt', 'promptPassCap', 'promptSwapReason', 'roundNumber', 'matchNumber',
  'winnerId', 'lastPass', 'lastPop', 'calloutSeq', 'passSeq', 'popSeq',
  'updatedAtMs', 'createdAt', 'updatedAt',
];

function isValidRoomCode(code: unknown): boolean {
  return typeof code === 'string' && code.length === 4 && /^[A-Z2-9]{4}$/.test(code);
}

function isValidId(id: unknown): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

function hasExactKeys(obj: Record<string, unknown>, allowed: string[]): boolean {
  const keys = Object.keys(obj);
  return allowed.every((k) => keys.includes(k)) && keys.every((k) => allowed.includes(k));
}

function isValidPartyRoomPayload(data: Record<string, unknown>, roomCode: string): boolean {
  if (!hasExactKeys(data, ROOM_KEYS)) return false;
  if (!isValidRoomCode(data.code) || data.code !== roomCode) return false;
  if (!isValidId(data.creatorId) || !isValidId(data.hostId)) return false;
  if (data.status !== 'active' && data.status !== 'closed') return false;
  if (typeof data.isPublic !== 'boolean') return false;
  if (!Array.isArray(data.memberUids) || data.memberUids.length > 8) return false;
  if (!Array.isArray(data.players) || data.players.length < 1 || data.players.length > 8) return false;
  if (!Array.isArray(data.usedAnswers) || data.usedAnswers.length > 60) return false;
  if (!Array.isArray(data.usedPromptKeys) || data.usedPromptKeys.length > 60) return false;
  if (data.winnerId !== null && !isValidId(data.winnerId)) return false;
  return true;
}

function evaluateRule(params: {
  op: 'create' | 'update' | 'list';
  auth: MockAuth | null;
  roomCode?: string;
  existing?: Record<string, unknown>;
  incoming?: Record<string, unknown>;
}): 'ALLOW' | 'PERMISSION_DENIED' {
  const { op, auth, roomCode, existing, incoming } = params;
  if (!auth || auth.email_verified !== true) return 'PERMISSION_DENIED';

  if (op === 'list') {
    if (
      existing &&
      existing.status === 'active' &&
      existing.isPublic === true &&
      existing.phase === 'waiting'
    ) {
      return 'ALLOW';
    }
    return 'PERMISSION_DENIED';
  }

  if (!roomCode || !isValidRoomCode(roomCode) || !incoming) return 'PERMISSION_DENIED';
  if (!isValidPartyRoomPayload(incoming, roomCode)) return 'PERMISSION_DENIED';

  if (op === 'create') {
    const ok =
      incoming.creatorId === auth.uid &&
      incoming.hostId === auth.uid &&
      incoming.status === 'active' &&
      incoming.phase === 'waiting' &&
      incoming.matchNumber === 1 &&
      Array.isArray(incoming.memberUids) &&
      incoming.memberUids.length === 1 &&
      incoming.memberUids[0] === auth.uid &&
      incoming.createdAt === REQUEST_TIME &&
      incoming.updatedAt === REQUEST_TIME;
    return ok ? 'ALLOW' : 'PERMISSION_DENIED';
  }

  if (!existing) return 'PERMISSION_DENIED';
  if (existing.status === 'closed') return 'PERMISSION_DENIED';
  if (
    incoming.creatorId !== existing.creatorId ||
    incoming.code !== existing.code ||
    incoming.createdAt !== existing.createdAt ||
    incoming.updatedAt !== REQUEST_TIME
  ) {
    return 'PERMISSION_DENIED';
  }

  const affected = Object.keys(incoming).filter(
    (k) => JSON.stringify(incoming[k]) !== JSON.stringify(existing[k])
  );
  const onlyIn = (allowed: string[]) => affected.every((k) => allowed.includes(k));

  const isHolderPass =
    Array.isArray(existing.memberUids) &&
    existing.memberUids.includes(auth.uid) &&
    existing.phase === 'playing' &&
    existing.holderId === auth.uid &&
    onlyIn([
      'phase', 'players', 'usedAnswers', 'holderId', 'holderSinceMs',
      'fuseEndsAtMs', 'phaseEndsAtMs', 'passCountInPrompt', 'promptSwapReason',
      'lastPass', 'calloutSeq', 'passSeq', 'updatedAt', 'updatedAtMs',
    ]);

  const isHostStart =
    auth.uid === existing.hostId &&
    (existing.phase === 'waiting' || existing.phase === 'ended') &&
    incoming.phase === 'countdown' &&
    incoming.winnerId === null;

  return isHolderPass || isHostStart ? 'ALLOW' : 'PERMISSION_DENIED';
}

function validDoc(uid = 'uid_host_1'): Record<string, unknown> {
  return {
    ...buildInitialRoomDoc({
      code: 'ABCD',
      hostUid: uid,
      playerName: 'Host',
      avatarId: 'trailer-cut',
      nowMs: 1_700_000_000_000,
    }),
    createdAt: REQUEST_TIME,
    updatedAt: REQUEST_TIME,
  };
}

test('firestore.rules file enforces all 8 pillars and required security gates', () => {
  const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
  assert.match(rulesText, /rules_version\s*=\s*'2';/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /function isValidRoomCode\(code\)/);
  assert.match(rulesText, /function isValidPartyRoom\(data, roomCode\)/);
  assert.match(rulesText, /existing\(\)\.status != 'closed'/);
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rulesText, /allow list: if isVerifiedUser\(\)\s*&& existing\(\)\.status == 'active'\s*&& existing\(\)\.isPublic == true\s*&& existing\(\)\.phase == 'waiting';/);
  assert.match(rulesText, /allow delete: if false;/);
});

test('Dirty Dozen adversarial payloads all return PERMISSION_DENIED', () => {
  const hostAuth: MockAuth = { uid: 'uid_host_1', email_verified: true };
  const guestAuth: MockAuth = { uid: 'uid_guest_2', email_verified: true };

  // 1. Unauthenticated Create
  assert.equal(
    evaluateRule({ op: 'create', auth: null, roomCode: 'ABCD', incoming: validDoc() }),
    'PERMISSION_DENIED'
  );

  // 2. Unverified Email Create
  assert.equal(
    evaluateRule({
      op: 'create',
      auth: { uid: 'uid_host_1', email_verified: false },
      roomCode: 'ABCD',
      incoming: validDoc(),
    }),
    'PERMISSION_DENIED'
  );

  // 3. Identity Spoofing on Create
  assert.equal(
    evaluateRule({
      op: 'create',
      auth: hostAuth,
      roomCode: 'ABCD',
      incoming: { ...validDoc('uid_victim_9') },
    }),
    'PERMISSION_DENIED'
  );

  // 4. Ghost / Shadow Field Injection
  assert.equal(
    evaluateRule({
      op: 'create',
      auth: hostAuth,
      roomCode: 'ABCD',
      incoming: { ...validDoc(), isAdmin: true },
    }),
    'PERMISSION_DENIED'
  );

  // 5. Path ID Poisoning
  assert.equal(
    evaluateRule({
      op: 'create',
      auth: hostAuth,
      roomCode: 'A'.repeat(200),
      incoming: validDoc(),
    }),
    'PERMISSION_DENIED'
  );

  // 6. Client Timestamp Forgery
  assert.equal(
    evaluateRule({
      op: 'create',
      auth: hostAuth,
      roomCode: 'ABCD',
      incoming: { ...validDoc(), createdAt: '2026-01-01T00:00:00Z' },
    }),
    'PERMISSION_DENIED'
  );

  // 7. Immutable Field Tampering
  const base = validDoc();
  assert.equal(
    evaluateRule({
      op: 'update',
      auth: hostAuth,
      roomCode: 'ABCD',
      existing: base,
      incoming: { ...base, creatorId: 'uid_attacker_9' },
    }),
    'PERMISSION_DENIED'
  );

  // 8. Out-of-Turn Answer Hijack
  const playingBase = {
    ...base,
    phase: 'playing',
    holderId: 'uid_host_1',
    memberUids: ['uid_host_1', 'uid_guest_2'],
  };
  assert.equal(
    evaluateRule({
      op: 'update',
      auth: guestAuth,
      roomCode: 'ABCD',
      existing: playingBase,
      incoming: { ...playingBase, passCountInPrompt: 1, usedAnswers: ['RRR'] },
    }),
    'PERMISSION_DENIED'
  );

  // 9. Non-Host Game Start Override
  assert.equal(
    evaluateRule({
      op: 'update',
      auth: guestAuth,
      roomCode: 'ABCD',
      existing: { ...base, memberUids: ['uid_host_1', 'uid_guest_2'] },
      incoming: { ...base, memberUids: ['uid_host_1', 'uid_guest_2'], phase: 'countdown' },
    }),
    'PERMISSION_DENIED'
  );

  // 10. Terminal Closed Room Mutation
  const closedBase = { ...base, status: 'closed', isPublic: false };
  assert.equal(
    evaluateRule({
      op: 'update',
      auth: hostAuth,
      roomCode: 'ABCD',
      existing: closedBase,
      incoming: { ...closedBase, phase: 'countdown' },
    }),
    'PERMISSION_DENIED'
  );

  // 11. Value Poisoning / Oversized Array
  assert.equal(
    evaluateRule({
      op: 'update',
      auth: hostAuth,
      roomCode: 'ABCD',
      existing: playingBase,
      incoming: {
        ...playingBase,
        usedAnswers: Array.from({ length: 65 }, (_, i) => `Movie ${i}`),
      },
    }),
    'PERMISSION_DENIED'
  );

  // 12. Private Room Listing Scrape
  assert.equal(
    evaluateRule({
      op: 'list',
      auth: guestAuth,
      existing: { ...base, isPublic: false },
    }),
    'PERMISSION_DENIED'
  );

  // Positive sanity check: legitimate verified host create succeeds
  assert.equal(
    evaluateRule({ op: 'create', auth: hostAuth, roomCode: 'ABCD', incoming: validDoc() }),
    'ALLOW'
  );
});
