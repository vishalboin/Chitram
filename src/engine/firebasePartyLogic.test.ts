import assert from 'node:assert/strict';
import test from 'node:test';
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
} from './firebasePartyLogic';
import { buildRoundFromQuestion, getPartyReadyQuestions } from './questionBank';

function makeRoom(overrides?: Partial<FirestorePartyRoomDoc>): FirestorePartyRoomDoc {
  const base = buildInitialRoomDoc({
    code: 'TFI4',
    hostUid: 'uid_host_1',
    playerName: 'Vishal',
    avatarId: 'trailer-cut',
    settings: { maxPlayers: 4, isPrivate: false, fillWithBots: false },
    nowMs: 1_700_000_000_000,
  });
  return {
    ...base,
    createdAt: 'SERVER_TS',
    updatedAt: 'SERVER_TS',
    ...overrides,
  };
}

function assertNoUndefinedValues(obj: unknown, path = 'root'): void {
  if (obj === undefined) {
    assert.fail(`Found undefined at ${path}`);
  }
  if (obj === null || typeof obj !== 'object') return;
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => assertNoUndefinedValues(item, `${path}[${idx}]`));
    return;
  }
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    assert.notEqual(value, undefined, `Firestore payload must not contain undefined at ${path}.${key}`);
    assertNoUndefinedValues(value, `${path}.${key}`);
  }
}

test('buildInitialRoomDoc creates a schema-clean Firestore document with zero undefined values', () => {
  const room = makeRoom();
  assertNoUndefinedValues(room);
  assert.equal(room.code, 'TFI4');
  assert.equal(room.creatorId, 'uid_host_1');
  assert.equal(room.hostId, 'uid_host_1');
  assert.equal(room.status, 'active');
  assert.equal(room.isPublic, true);
  assert.deepEqual(room.memberUids, ['uid_host_1']);
  assert.equal(room.players.length, 1);
  assert.equal(room.players[0].isHost, true);
  assert.equal(room.players[0].liveTyping, '');
  assert.equal(room.matchNumber, 1);

  const summary = toPublicRoomSummary(room);
  assert.equal(summary.code, 'TFI4');
  assert.equal(summary.hostName, 'Vishal');
  assert.equal(summary.playerCount, 1);
});

test('applyJoinRoom adds friend cleanly without mutating host seat and blocks full/started rooms', () => {
  const room = makeRoom();
  const joined = applyJoinRoom(room, {
    uid: 'uid_friend_2',
    playerName: 'NaniFan',
    avatarId: 'morning-show',
    nowMs: 1_700_000_001_000,
  });
  assert.equal(joined.ok, true);
  if (!joined.ok) return;

  assertNoUndefinedValues(joined.patch);
  assert.deepEqual(joined.patch.memberUids, ['uid_host_1', 'uid_friend_2']);
  assert.equal(joined.patch.players.length, 2);
  assert.deepEqual(joined.patch.players[0], room.players[0]);
  assert.equal(joined.patch.players[1].id, 'uid_friend_2');
  assert.equal(joined.patch.players[1].isHost, false);
  assert.equal(joined.patch.players[1].isBot, false);

  const playingRoom = { ...room, ...joined.patch, phase: 'playing' as const };
  const lateJoin = applyJoinRoom(playingRoom, {
    uid: 'uid_late_3',
    playerName: 'Late',
    avatarId: 'trailer-cut',
    nowMs: 1_700_000_002_000,
  });
  assert.equal(lateJoin.ok, false);
});

test('applyLeaveRoom migrates host to remaining friend and closes room when last human leaves', () => {
  const room = makeRoom();
  const join = applyJoinRoom(room, {
    uid: 'uid_friend_2',
    playerName: 'Arjun',
    avatarId: 'week-one',
    nowMs: 1_700_000_001_000,
  });
  assert.equal(join.ok, true);
  if (!join.ok) return;

  const twoPlayerRoom: FirestorePartyRoomDoc = { ...room, ...join.patch };
  const hostLeaves = applyLeaveRoom(twoPlayerRoom, {
    uid: 'uid_host_1',
    nowMs: 1_700_000_002_000,
  });
  assert.equal(hostLeaves.ok, true);
  if (!hostLeaves.ok) return;

  assert.equal(hostLeaves.patch.status, 'active');
  assert.equal(hostLeaves.patch.hostId, 'uid_friend_2');
  assert.deepEqual(hostLeaves.patch.memberUids, ['uid_friend_2']);
  assert.equal(hostLeaves.patch.players[0].id, 'uid_friend_2');
  assert.equal(hostLeaves.patch.players[0].isHost, true);

  const onePlayerRoom: FirestorePartyRoomDoc = { ...twoPlayerRoom, ...hostLeaves.patch };
  const lastLeaves = applyLeaveRoom(onePlayerRoom, {
    uid: 'uid_friend_2',
    nowMs: 1_700_000_003_000,
  });
  assert.equal(lastLeaves.ok, true);
  if (!lastLeaves.ok) return;

  assert.equal(lastLeaves.patch.status, 'closed');
  assert.equal(lastLeaves.patch.isPublic, false);
  assert.deepEqual(lastLeaves.patch.memberUids, []);
  assert.equal(lastLeaves.patch.players.length >= 1, true);
  assertNoUndefinedValues(lastLeaves.patch);
});

test('full multiplayer round flow: add/remove bot, start, load prompt, turn pass, meltdown, ended, rematch', () => {
  let room = makeRoom();
  const addBotRes = applyAddBot(room, { hostUid: 'uid_host_1', nowMs: 1_700_000_001_000 });
  assert.equal(addBotRes.ok, true);
  if (!addBotRes.ok) return;
  room = { ...room, ...addBotRes.patch };
  assert.equal(room.players.length, 2);
  const botId = room.players[1].id;

  const removeBotRes = applyRemoveBot(room, {
    hostUid: 'uid_host_1',
    botId,
    nowMs: 1_700_000_002_000,
  });
  assert.equal(removeBotRes.ok, true);
  if (!removeBotRes.ok) return;
  room = { ...room, ...removeBotRes.patch };
  assert.equal(room.players.length, 1);

  // Starting solo auto-adds a studio bot so match always has >= 2 players
  const startRes = applyStartOrRematch(room, {
    hostUid: 'uid_host_1',
    nowMs: 1_700_000_003_000,
  });
  assert.equal(startRes.ok, true);
  if (!startRes.ok) return;
  assertNoUndefinedValues(startRes.patch);
  room = { ...room, ...startRes.patch };
  assert.equal(room.phase, 'countdown');
  assert.equal(room.players.length, 2);

  // Load prompt
  const ready = getPartyReadyQuestions(25);
  const firstEntry = ready[0].entry;
  const roundPrompt = buildRoundFromQuestion(firstEntry, 1)!;
  const loadRes = applyLoadNextPrompt(room, {
    hostUid: 'uid_host_1',
    roundPrompt,
    promptKey: firstEntry.key,
    fuseMs: 18_000,
    nowMs: 1_700_000_006_000,
  });
  assert.equal(loadRes.ok, true);
  if (!loadRes.ok) return;
  assertNoUndefinedValues(loadRes.patch);
  room = { ...room, ...loadRes.patch };
  assert.equal(room.phase, 'playing');
  assert.equal(room.holderId, 'uid_host_1');

  // Verify local client escalation projection computes smoothly without Firestore writes
  const earlyView = toClientRoomState(room, 1_700_000_006_500, {
    playerId: 'uid_host_1',
    text: 'Baahu',
  });
  assert.equal(earlyView.escalationLevel, 0);
  assert.equal(earlyView.players[0].liveTyping, 'Baahu');
  const urgentView = toClientRoomState(room, 1_700_000_023_500);
  assert.equal(urgentView.escalationLevel, 5);

  // Invalid turn is rejected cleanly without mutation
  const badTurn = applyTurnSubmission(room, {
    actorId: 'uid_host_1',
    rawInput: 'NotARealMovieXYZ999',
    roundPrompt,
    nowMs: 1_700_000_008_000,
  });
  assert.equal(badTurn.accepted, false);

  // Valid turn passes reel to seat 1
  const validTitle = roundPrompt.answers[0].canonical;
  const goodTurn = applyTurnSubmission(room, {
    actorId: 'uid_host_1',
    rawInput: validTitle,
    roundPrompt,
    nowMs: 1_700_000_009_000,
  });
  assert.equal(goodTurn.accepted, true);
  if (!goodTurn.accepted) return;
  assertNoUndefinedValues(goodTurn.patch);
  room = { ...room, ...goodTurn.patch };
  assert.equal(room.passCountInPrompt, 1);
  assert.equal(room.usedAnswers.length, 1);
  assert.notEqual(room.holderId, 'uid_host_1');

  // Meltdown eliminates the bot once lives reach 0
  room.players[1].lives = 1;
  const meltRes = applyFuseMeltdown(room, {
    hostUid: 'uid_host_1',
    roundPrompt,
    nowMs: 1_700_000_025_000,
  });
  assert.equal(meltRes.ok, true);
  if (!meltRes.ok) return;
  assertNoUndefinedValues(meltRes.patch);
  room = { ...room, ...meltRes.patch };
  assert.equal(room.phase, 'pop_freeze');
  assert.equal(room.lastPop?.eliminated, true);

  const endRes = applyAdvancePopFreeze(room, {
    hostUid: 'uid_host_1',
    nowMs: 1_700_000_027_000,
  });
  assert.equal(endRes.ok, true);
  if (!endRes.ok) return;
  room = { ...room, ...endRes.patch };
  assert.equal(room.phase, 'ended');
  assert.equal(room.winnerId, 'uid_host_1');

  // Host rematch increments matchNumber and clears winnerId
  const rematchRes = applyStartOrRematch(room, {
    hostUid: 'uid_host_1',
    nowMs: 1_700_000_030_000,
  });
  assert.equal(rematchRes.ok, true);
  if (!rematchRes.ok) return;
  assert.equal(rematchRes.patch.phase, 'countdown');
  assert.equal(rematchRes.patch.matchNumber, 2);
  assert.equal(rematchRes.patch.winnerId, null);
});
