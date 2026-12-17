import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY_1_EDITION } from '../data/day1';
import { BOX_OFFICE_AVATARS, isAvatarUnlocked } from '../data/boxOfficeAvatars';
import {
  DEFAULT_PARTY_SETTINGS,
  applyMeterGain,
  clampPartySettings,
  computeEscalationLevel,
  computePostPassFuseMs,
  computePromptPassCap,
  createPartyPlayer,
  getNextAlivePlayerId,
  pickBotAnswer,
  processTurnSubmission,
  resolveFuseMeltdown,
  rollFuseDurationMs,
} from './partyEngine';

test('Box-Office Run avatars follow strict sequential milestone progression', () => {
  assert.equal(BOX_OFFICE_AVATARS.length, 8);
  for (let i = 1; i < BOX_OFFICE_AVATARS.length; i++) {
    assert.ok(
      BOX_OFFICE_AVATARS[i].tier === BOX_OFFICE_AVATARS[i - 1].tier + 1,
      'Avatar tiers must increment strictly by 1'
    );
    assert.ok(
      BOX_OFFICE_AVATARS[i].unlockStreak > BOX_OFFICE_AVATARS[i - 1].unlockStreak,
      'Unlock streak days must be strictly ascending'
    );
  }
  assert.equal(isAvatarUnlocked('trailer-cut', 0), true);
  assert.equal(isAvatarUnlocked('morning-show', 2), false);
  assert.equal(isAvatarUnlocked('morning-show', 3), true);
  assert.equal(isAvatarUnlocked('days-365', 150), true);
});

test('Hidden fuse rolls within configured bounds and applies 9s safety floor with late rally taper', () => {
  const settings = clampPartySettings();
  for (let i = 0; i < 20; i++) {
    const fuse = rollFuseDurationMs(settings);
    assert.ok(fuse >= settings.fuseMinMs && fuse <= settings.fuseMaxMs);
  }

  // Inherited fuse below 9s resets to full 9s throughout normal rallies
  assert.equal(computePostPassFuseMs(3100, 1, 9000), 9000);
  assert.equal(computePostPassFuseMs(4200, 6, 9000), 9000);
  assert.equal(computePostPassFuseMs(14200, 2, 9000), 14200);
  // Gentle marathon taper after pass 12+ and 16+ so games stay brisk without feeling abrupt
  assert.equal(computePostPassFuseMs(2500, 12, 9000), 7500);
  assert.equal(computePostPassFuseMs(2000, 16, 9000), 6000);
});

test('Escalation stages progress from 0 to 5 cleanly by hold duration', () => {
  assert.equal(computeEscalationLevel(200, 15000), 0);
  assert.equal(computeEscalationLevel(1500, 15000), 1);
  assert.equal(computeEscalationLevel(2900, 15000), 2);
  assert.equal(computeEscalationLevel(4500, 15000), 3);
  assert.equal(computeEscalationLevel(6200, 15000), 4);
  assert.equal(computeEscalationLevel(7800, 15000), 5);
  assert.equal(computeEscalationLevel(500, 1000), 5);
});

test('Valid movie passes potato, rejects duplicates, and fills rarity meter for +1 life', () => {
  const prompt = DAY_1_EDITION.rounds[0];
  const p1 = createPartyPlayer({
    id: 'p1',
    name: 'Vishal',
    avatarId: 'trailer-cut',
    seatIndex: 0,
    startingLives: 2,
    isHost: true,
  });
  const p2 = createPartyPlayer({
    id: 'p2',
    name: 'Raju [BOT]',
    avatarId: 'days-25',
    seatIndex: 1,
    startingLives: 2,
    isBot: true,
  });
  const used = new Set<string>();
  const validMovie = prompt.answers[0].canonical;

  // Out-of-turn submission rejected
  const wrongTurn = processTurnSubmission({
    playerId: 'p2',
    rawInput: validMovie,
    prompt,
    usedCanonicalKeys: used,
    players: [p1, p2],
    holderId: 'p1',
    remainingFuseMs: 10_000,
    passCountInPrompt: 0,
    settings: DEFAULT_PARTY_SETTINGS,
  });
  assert.equal(wrongTurn.accepted, false);

  // Valid submission passes to p2 with 9s floor
  const ok = processTurnSubmission({
    playerId: 'p1',
    rawInput: validMovie,
    prompt,
    usedCanonicalKeys: used,
    players: [p1, p2],
    holderId: 'p1',
    remainingFuseMs: 4_000,
    passCountInPrompt: 0,
    settings: DEFAULT_PARTY_SETTINGS,
  });
  assert.equal(ok.accepted, true);
  assert.equal(ok.nextHolderId, 'p2');
  assert.equal(ok.nextFuseMs, 9_000);
  assert.ok((ok.meterGain ?? 0) >= 120);

  // Duplicate movie on p2's turn is blocked
  const dup = processTurnSubmission({
    playerId: 'p2',
    rawInput: validMovie,
    prompt,
    usedCanonicalKeys: used,
    players: [p1, p2],
    holderId: 'p2',
    remainingFuseMs: 8_000,
    passCountInPrompt: 1,
    settings: DEFAULT_PARTY_SETTINGS,
  });
  assert.equal(dup.accepted, false);
  assert.match(dup.reason ?? '', /already used/i);

  // Banisa meter fill awards +1 extra ticket
  const lifeResult = applyMeterGain(p1, 'banisa', DEFAULT_PARTY_SETTINGS);
  assert.equal(lifeResult.gainedLife, true);
  assert.equal(p1.lives, 3);
});

test('Meltdown deducts life, skips eliminated seats, and crowns last survivor', () => {
  const p1 = createPartyPlayer({
    id: 'p1',
    name: 'Hero',
    avatarId: 'days-100',
    seatIndex: 0,
    startingLives: 2,
  });
  const p2 = createPartyPlayer({
    id: 'p2',
    name: 'Bot1',
    avatarId: 'week-one',
    seatIndex: 1,
    startingLives: 1,
    isBot: true,
  });
  const p3 = createPartyPlayer({
    id: 'p3',
    name: 'Bot2',
    avatarId: 'days-50',
    seatIndex: 2,
    startingLives: 1,
    isBot: true,
  });

  // p2 explodes and gets eliminated
  const pop1 = resolveFuseMeltdown([p1, p2, p3], 'p2');
  assert.ok(pop1);
  assert.equal(pop1.eliminated, true);
  assert.equal(pop1.gameOver, false);
  assert.equal(getNextAlivePlayerId([p1, p2, p3], 'p2'), 'p3');

  // p3 explodes and p1 wins
  const pop2 = resolveFuseMeltdown([p1, p2, p3], 'p3');
  assert.ok(pop2);
  assert.equal(pop2.eliminated, true);
  assert.equal(pop2.gameOver, true);
  assert.equal(pop2.winnerId, 'p1');
});

test('Bot answer picker chooses valid unused movies from prompt pool', () => {
  const prompt = DAY_1_EDITION.rounds[1];
  const used = new Set<string>();
  const pick1 = pickBotAnswer(prompt, used, () => 0.1);
  assert.ok(pick1);
  const res = processTurnSubmission({
    playerId: 'b1',
    rawInput: pick1,
    prompt,
    usedCanonicalKeys: used,
    players: [
      createPartyPlayer({
        id: 'b1',
        name: 'Bot',
        avatarId: 'days-25',
        seatIndex: 0,
        startingLives: 2,
        isBot: true,
      }),
    ],
    holderId: 'b1',
    remainingFuseMs: 12000,
    passCountInPrompt: 0,
    settings: DEFAULT_PARTY_SETTINGS,
  });
  assert.equal(res.accepted, true);
});

test('Prompt rotates cleanly once every seated alive player completes 3 successful turns', () => {
  assert.equal(computePromptPassCap(2, 30), 6);
  assert.equal(computePromptPassCap(3, 30), 9);
  assert.equal(computePromptPassCap(4, 30), 12);
  assert.equal(computePromptPassCap(5, 30), 15);
  assert.equal(computePromptPassCap(8, 30), 15);
  assert.equal(computePromptPassCap(4, 8), 6);

  const prompt = DAY_1_EDITION.rounds[0];
  const p1 = createPartyPlayer({
    id: 'p1',
    name: 'Vibo',
    avatarId: 'trailer-cut',
    seatIndex: 0,
    startingLives: 2,
    isHost: true,
  });
  const p2 = createPartyPlayer({
    id: 'p2',
    name: 'Raju [BOT]',
    avatarId: 'days-25',
    seatIndex: 1,
    startingLives: 2,
    isBot: true,
  });
  const players = [p1, p2];
  const used = new Set<string>();
  let holder: string | null = 'p1';

  for (let turn = 0; turn < 6; turn++) {
    const answer = pickBotAnswer(prompt, used, () => 0.1 + turn * 0.05)!;
    const res = processTurnSubmission({
      playerId: holder!,
      rawInput: answer,
      prompt,
      usedCanonicalKeys: used,
      players,
      holderId: holder,
      remainingFuseMs: 10_000,
      passCountInPrompt: turn,
      settings: DEFAULT_PARTY_SETTINGS,
    });
    assert.equal(res.accepted, true);
    assert.equal(res.promptCompleted, turn === 5);
    holder = res.nextHolderId ?? null;
  }
});
