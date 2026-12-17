import { RoundPrompt, TierId } from '../types/game';
import {
  ArenaPropTheme,
  BoxOfficeAvatarId,
  PartyPlayer,
  PartyRoomState,
  PartySettings,
} from '../types/party';
import { evaluateGuess } from './evaluator';
import { normalizeTeluguPhonetic } from './phonetic';
import { GLOBAL_DUBBED_TRAPS } from '../data/day1';

export const DEFAULT_PARTY_SETTINGS: PartySettings = {
  startingLives: 2,
  maxLives: 5,
  meterTarget: 600,
  fuseMinMs: 12_000,
  fuseMaxMs: 30_000,
  minTurnMs: 9_000,
  maxPlayers: 4,
  isPrivate: false,
  propTheme: 'reel-burn',
  fillWithBots: true,
};

export const METER_GAIN_BY_TIER: Record<Exclude<TierId, 'assam'>, number> = {
  routine: 120,
  cinephile: 220,
  cult: 340,
  banisa: 600,
};

export const HOLD_ESCALATION_MS = [1400, 2800, 4400, 6100, 7600] as const;
export const POP_FREEZE_MS = 1500;
export const PROMPT_SWAP_MS = 1300;
export const RALLY_SWAP_MS = 1400;
export const COUNTDOWN_MS = 3000;
export const TURNS_PER_PROMPT_PER_PLAYER = 3;
export const MAX_PASSES_PER_PROMPT = 15;

/**
 * Computes how many successful passes complete a prompt before rotating cleanly
 * to a fresh question: 3 turns per seated alive player (capped cleanly for
 * larger tables or smaller answer pools so prompts never grow stale).
 */
export function computePromptPassCap(
  alivePlayersCount: number,
  poolSize: number = 99
): number {
  const safeAlive = Math.max(2, alivePlayersCount);
  const byLaps = Math.min(MAX_PASSES_PER_PROMPT, safeAlive * TURNS_PER_PROMPT_PER_PLAYER);
  const byPool = Math.max(3, poolSize - 2);
  return Math.min(byLaps, byPool);
}

export function sanitizePlayerName(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, 16);
  return cleaned.length >= 2 ? cleaned : 'Cinephile';
}

export function sanitizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 4);
}

export function generateRoomCode(existingCodes: Set<string>): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 100; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    if (!existingCodes.has(code)) return code;
  }
  return `TFI${Math.floor(Math.random() * 9)}`;
}

export function clampPartySettings(partial?: Partial<PartySettings>): PartySettings {
  const merged: PartySettings = { ...DEFAULT_PARTY_SETTINGS, ...(partial ?? {}) };
  merged.startingLives = Math.min(5, Math.max(1, Math.round(merged.startingLives)));
  merged.maxLives = Math.min(5, Math.max(merged.startingLives, Math.round(merged.maxLives)));
  merged.meterTarget = Math.min(1200, Math.max(300, Math.round(merged.meterTarget / 50) * 50));
  merged.fuseMinMs = Math.min(25_000, Math.max(8_000, Math.round(merged.fuseMinMs)));
  merged.fuseMaxMs = Math.min(40_000, Math.max(merged.fuseMinMs + 2_000, Math.round(merged.fuseMaxMs)));
  merged.minTurnMs = Math.min(12_000, Math.max(4_000, Math.round(merged.minTurnMs)));
  merged.maxPlayers = Math.min(8, Math.max(2, Math.round(merged.maxPlayers)));
  merged.propTheme = 'reel-burn';
  merged.isPrivate = Boolean(merged.isPrivate);
  merged.fillWithBots = Boolean(merged.fillWithBots);
  return merged;
}

export function rollFuseDurationMs(settings: PartySettings, rng: () => number = Math.random): number {
  const span = Math.max(1000, settings.fuseMaxMs - settings.fuseMinMs);
  return Math.round(settings.fuseMinMs + rng() * span);
}

/**
 * Computes the safety-floor fuse after passing the hot potato.
 * Guarantees at least `minTurnMs` (9s) across normal rallies so players always have
 * time to finish typing multi-word Telugu movie titles; only gently tapers after pass 12+.
 */
export function computePostPassFuseMs(
  remainingFuseMs: number,
  passCountAfterTurn: number,
  minTurnMs: number
): number {
  let floorMs = minTurnMs;
  if (passCountAfterTurn >= 16) {
    floorMs = Math.min(minTurnMs, 6000);
  } else if (passCountAfterTurn >= 12) {
    floorMs = Math.min(minTurnMs, 7500);
  }
  return Math.max(remainingFuseMs, floorMs);
}

/**
 * Maps current hold duration into the 6 visual escalation stages (0..5),
 * mirroring Puffer Party's calm-start hold ramp without premature panic sirens.
 */
export function computeEscalationLevel(
  holdElapsedMs: number,
  fuseRemainingMs: number
): 0 | 1 | 2 | 3 | 4 | 5 {
  if (fuseRemainingMs <= 1200) return 5;
  let level = 0;
  for (const threshold of HOLD_ESCALATION_MS) {
    if (holdElapsedMs >= threshold) level++;
  }
  return Math.min(5, Math.max(0, level)) as 0 | 1 | 2 | 3 | 4 | 5;
}

export function getNextAlivePlayerId(
  players: PartyPlayer[],
  currentHolderId: string | null
): string | null {
  const ordered = [...players].sort((a, b) => a.seatIndex - b.seatIndex);
  const alive = ordered.filter((p) => p.lives > 0);
  if (alive.length === 0) return null;
  if (!currentHolderId) return alive[0].id;

  const currentSeat = ordered.find((p) => p.id === currentHolderId)?.seatIndex ?? -1;
  const after = alive.find((p) => p.seatIndex > currentSeat);
  return (after ?? alive[0]).id;
}

export function applyMeterGain(
  player: PartyPlayer,
  tier: Exclude<TierId, 'assam'>,
  settings: PartySettings
): { meterGain: number; gainedLife: boolean } {
  const gain = METER_GAIN_BY_TIER[tier];
  player.meterTotal += gain;
  player.meterSegs.push({ tier, amount: gain });

  let gainedLife = false;
  if (player.meterTotal >= settings.meterTarget) {
    player.meterTotal = player.meterTotal - settings.meterTarget;
    if (player.lives < settings.maxLives) {
      player.lives += 1;
      gainedLife = true;
    }
    // Keep visual overflow segment cleanly proportional if overflow remains
    player.meterSegs = player.meterTotal > 0 ? [{ tier, amount: player.meterTotal }] : [];
  }

  return { meterGain: gain, gainedLife };
}

export interface SubmissionResult {
  accepted: boolean;
  reason?: string;
  isTrap?: boolean;
  movieTitle?: string;
  year?: number;
  tier?: Exclude<TierId, 'assam'>;
  meterGain?: number;
  gainedLife?: boolean;
  nextHolderId?: string | null;
  nextFuseMs?: number;
  promptCompleted?: boolean;
}

/**
 * Pure server-authoritative answer evaluation + hot-potato pass mutation.
 */
export function processTurnSubmission(params: {
  playerId: string;
  rawInput: string;
  prompt: RoundPrompt;
  usedCanonicalKeys: Set<string>;
  players: PartyPlayer[];
  holderId: string | null;
  remainingFuseMs: number;
  passCountInPrompt: number;
  settings: PartySettings;
}): SubmissionResult {
  const {
    playerId,
    rawInput,
    prompt,
    usedCanonicalKeys,
    players,
    holderId,
    remainingFuseMs,
    passCountInPrompt,
    settings,
  } = params;

  if (holderId !== playerId) {
    return { accepted: false, reason: 'Wait for the spotlight!', isTrap: false };
  }

  const player = players.find((p) => p.id === playerId);
  if (!player || player.lives <= 0) {
    return { accepted: false, reason: 'You are out!', isTrap: false };
  }

  const outcome = evaluateGuess(rawInput, prompt, GLOBAL_DUBBED_TRAPS);
  if (!outcome.valid) {
    return {
      accepted: false,
      reason: outcome.reason,
      isTrap: outcome.isTrap,
    };
  }

  const dedupeKey = normalizeTeluguPhonetic(outcome.entry.canonical);
  if (usedCanonicalKeys.has(dedupeKey)) {
    return {
      accepted: false,
      reason: `${outcome.entry.canonical} already used!`,
      isTrap: true,
    };
  }

  usedCanonicalKeys.add(dedupeKey);

  const tier: Exclude<TierId, 'assam'> =
    outcome.tier === 'assam' ? 'routine' : outcome.tier;
  const { meterGain, gainedLife } = applyMeterGain(player, tier, settings);

  player.stats.passes += 1;
  if (tier === 'cult' || tier === 'banisa') {
    player.stats.rarePasses += 1;
  }
  player.liveTyping = '';

  const nextPassCount = passCountInPrompt + 1;
  const nextFuseMs = computePostPassFuseMs(remainingFuseMs, nextPassCount, settings.minTurnMs);
  const nextHolderId = getNextAlivePlayerId(players, playerId);
  const aliveCount = players.filter((p) => p.lives > 0).length;
  const passCap = computePromptPassCap(aliveCount, prompt.answers.length);
  const remainingUnused = prompt.answers.filter(
    (a) => !usedCanonicalKeys.has(normalizeTeluguPhonetic(a.canonical))
  ).length;
  const promptCompleted = nextPassCount >= passCap || remainingUnused === 0;

  return {
    accepted: true,
    movieTitle: outcome.entry.canonical,
    year: outcome.entry.year,
    tier,
    meterGain,
    gainedLife,
    nextHolderId,
    nextFuseMs,
    promptCompleted,
  };
}

export interface PopOutcome {
  victimId: string;
  remainingLives: number;
  eliminated: boolean;
  winnerId: string | null;
  gameOver: boolean;
}

/**
 * Resolves a hot-potato meltdown/pop on the active holder.
 */
export function resolveFuseMeltdown(
  players: PartyPlayer[],
  holderId: string | null
): PopOutcome | null {
  if (!holderId) return null;
  const victim = players.find((p) => p.id === holderId);
  if (!victim) return null;

  victim.lives = Math.max(0, victim.lives - 1);
  victim.stats.popsTaken += 1;
  victim.liveTyping = '';

  const alive = players.filter((p) => p.lives > 0);
  const gameOver = alive.length <= 1;
  const winnerId = alive.length === 1 ? alive[0].id : null;

  return {
    victimId: victim.id,
    remainingLives: victim.lives,
    eliminated: victim.lives === 0,
    winnerId,
    gameOver,
  };
}

export function createPartyPlayer(params: {
  id: string;
  name: string;
  avatarId: BoxOfficeAvatarId;
  seatIndex: number;
  startingLives: number;
  isBot?: boolean;
  isHost?: boolean;
}): PartyPlayer {
  return {
    id: params.id,
    name: params.name,
    avatarId: params.avatarId,
    seatIndex: params.seatIndex,
    lives: params.startingLives,
    isBot: Boolean(params.isBot),
    connected: true,
    isHost: Boolean(params.isHost),
    meterTotal: 0,
    meterSegs: [],
    liveTyping: '',
    stats: {
      passes: 0,
      rarePasses: 0,
      popsTaken: 0,
    },
  };
}

export function pickBotAnswer(
  prompt: RoundPrompt,
  usedCanonicalKeys: Set<string>,
  rng: () => number = Math.random
): string | null {
  // Bots prefer recognizable/mid-tier films (top 45% of pool) so human players still get to snipe deep cuts
  const available = prompt.answers.filter(
    (a) => !usedCanonicalKeys.has(normalizeTeluguPhonetic(a.canonical))
  );
  if (available.length === 0) return null;
  const poolCap = Math.max(1, Math.min(available.length, Math.ceil(available.length * 0.45)));
  const pick = available[Math.floor(rng() * poolCap)];
  return pick?.canonical ?? null;
}

export function createEmptyRoomSnapshot(
  code: string,
  propTheme: ArenaPropTheme = 'reel-burn'
): PartyRoomState {
  return {
    code,
    phase: 'waiting',
    settings: { ...DEFAULT_PARTY_SETTINGS, propTheme },
    players: [],
    prompt: null,
    usedAnswers: [],
    holderId: null,
    holderSinceMs: null,
    phaseEndsAtMs: null,
    countdownEndsAtMs: null,
    escalationLevel: 0,
    passCountInPrompt: 0,
    promptPassCap: 6,
    promptSwapReason: null,
    roundNumber: 0,
    winnerId: null,
    lastPass: null,
    lastPop: null,
    serverNowMs: Date.now(),
  };
}
