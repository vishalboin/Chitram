import { AnswerEntry, CompletedDailyRun, RoundPrompt, TierId, TierMeta } from '../types/game';

export const MAX_ROUNDS = 7;
export const ROUND_DURATION_MS = 25_000;
export const MAX_TOTAL_SCORE = 7_000;

/**
 * 72% cultural familiarity anchor + 28% relative live popularity.
 * Satisfies >= 65% cultural familiarity anchor so household hits never land in Banisa.
 */
export const CULTURAL_WEIGHT = 0.72;
export const LIVE_WEIGHT = 0.28;

export const TIERS: Record<TierId, TierMeta> = {
  assam: {
    id: 'assam',
    label: 'Assam',
    emoji: '🚂',
    color: '#C84B4B',
    minScore: 0,
    maxScore: 0,
    tagline: 'No pick locked',
  },
  routine: {
    id: 'routine',
    label: 'Routine',
    emoji: '😐',
    color: '#7E848E',
    minScore: 50,
    maxScore: 250,
    tagline: 'Popular pick',
  },
  cinephile: {
    id: 'cinephile',
    label: 'Cinephile',
    emoji: '🎬',
    color: '#3C91A6',
    minScore: 251,
    maxScore: 550,
    tagline: 'Solid recall',
  },
  cult: {
    id: 'cult',
    label: 'Cult Fan',
    emoji: '🔥',
    color: '#DE7A22',
    minScore: 551,
    maxScore: 850,
    tagline: 'Cult classic or meme favorite',
  },
  banisa: {
    id: 'banisa',
    label: 'Banisa',
    emoji: '🫡',
    color: '#E2A83B',
    minScore: 851,
    maxScore: 1000,
    tagline: 'Deep archival cut',
  },
};

export const RARITY_TRACK_TIERS: Exclude<TierId, 'assam'>[] = [
  'routine',
  'cinephile',
  'cult',
  'banisa',
];

const TIER_CEILING_SCORE: Record<Exclude<TierId, 'assam'>, number> = {
  routine: 250,
  cinephile: 550,
  cult: 850,
  banisa: 1000,
};

export function getTierForScore(score: number): TierId {
  if (score <= 0) return 'assam';
  if (score <= 250) return 'routine';
  if (score <= 550) return 'cinephile';
  if (score <= 850) return 'cult';
  return 'banisa';
}

/**
 * Maps effective popularity (0..1) cleanly onto the four tier bands:
 * - >= 0.78  -> Routine   (50..250)
 * - 0.50..0.78 -> Cinephile (251..550)
 * - 0.20..0.50 -> Cult Fan  (551..850)  [beloved classics + viral/trolled meme films]
 * - < 0.20   -> Banisa    (851..1000) [true deep-vault & low-recall archival cuts]
 */
function popularityToRawScore(p: number): number {
  const clamped = Math.min(1, Math.max(0, p));
  if (clamped >= 0.78) {
    return Math.round(50 + ((1 - clamped) / 0.22) * 200);
  }
  if (clamped >= 0.50) {
    return Math.round(251 + ((0.78 - clamped) / 0.28) * 299);
  }
  if (clamped >= 0.20) {
    return Math.round(551 + ((0.50 - clamped) / 0.30) * 299);
  }
  return Math.round(851 + ((0.20 - clamped) / 0.20) * 149);
}

export function calculateCalibratedScore(
  entry: AnswerEntry,
  prompt: Pick<RoundPrompt, 'answers' | 'maxTier'>,
  extraPickCounts?: Record<string, number>
): { score: number; tier: TierId; effectivePopularity: number } {
  const maxPickCount = prompt.answers.reduce((max, item) => {
    const count = item.pickCount + (extraPickCounts?.[item.id] ?? 0);
    return count > max ? count : max;
  }, 1);

  const entryPicks = entry.pickCount + (extraPickCounts?.[entry.id] ?? 0);
  // Crowd pick counts follow a power law (~pop^2); sqrt puts live picks back on 0..1 scale.
  const linearRatio = Math.min(1, Math.max(0, entryPicks / Math.max(maxPickCount, 1)));
  const livePopularity = Math.sqrt(linearRatio);
  const baseline = Math.min(1, Math.max(0, entry.baselinePopularity));

  const effectivePopularity = CULTURAL_WEIGHT * baseline + LIVE_WEIGHT * livePopularity;
  const rawScore = popularityToRawScore(effectivePopularity);

  const ceiling = TIER_CEILING_SCORE[prompt.maxTier] ?? 1000;
  const clampedScore = Math.min(ceiling, Math.max(50, rawScore));

  return {
    score: clampedScore,
    tier: getTierForScore(clampedScore),
    effectivePopularity,
  };
}

export function getVerdictForTotal(totalScore: number): { title: string; subtitle: string } {
  if (totalScore >= 5500) {
    return { title: 'Certified TFI Banisa', subtitle: 'Every B-center matinee by heart.' };
  }
  if (totalScore >= 4000) {
    return { title: 'Cult Archivist', subtitle: 'Sharp recall across eras and cuts.' };
  }
  if (totalScore >= 2500) {
    return { title: 'FDFS Cinephile', subtitle: 'Steady instincts across all seven reels.' };
  }
  if (totalScore >= 1000) {
    return { title: 'Matinee Regular', subtitle: 'Safe picks today — unspool rarer cuts next round.' };
  }
  return { title: 'Assam', subtitle: '25 seconds goes fast.' };
}

export function formatWhatsAppShareText(run: CompletedDailyRun, editionCode: string): string {
  const emojiRow = run.results.map((r) => TIERS[r.tier].emoji).join('');
  const verdict = getVerdictForTotal(run.totalScore).title;
  const lines = [
    `చిత్రం · CHITRAM ${editionCode}`,
    emojiRow,
    `${run.totalScore.toLocaleString('en-IN')} / 7,000 ft · ${verdict}`,
  ];
  if (run.archivalCut) {
    lines.push('🎞️ 35MM ARCHIVAL CUT');
  }
  return lines.join('\n');
}

/**
 * Computes time remaining until the next 00:00:00 IST (UTC+05:30).
 */
export function getIstMidnightCountdown(now: Date = new Date()): {
  hours: number;
  minutes: number;
  seconds: number;
  formatted: string;
} {
  const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
  const istNowMs = now.getTime() + IST_OFFSET_MS;
  const DAY_MS = 24 * 60 * 60 * 1000;
  const msIntoIstDay = ((istNowMs % DAY_MS) + DAY_MS) % DAY_MS;
  const remainingMs = DAY_MS - msIntoIstDay;

  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    hours,
    minutes,
    seconds,
    formatted: `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`,
  };
}
