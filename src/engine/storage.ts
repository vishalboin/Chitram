import { CompletedDailyRun, PlayerStats, TierId } from '../types/game';

const RUN_STORAGE_KEY = 'chitram_daily_run_v1';
const STATS_STORAGE_KEY = 'chitram_player_stats_v1';
const PICKS_STORAGE_KEY = 'chitram_local_picks_v1';

export function createInitialStats(): PlayerStats {
  return {
    gamesPlayed: 0,
    currentStreak: 0,
    maxStreak: 0,
    bestScore: 0,
    totalPointsAccumulated: 0,
    lastCompletedEdition: null,
    tierCounts: {
      assam: 0,
      routine: 0,
      cinephile: 0,
      cult: 0,
      banisa: 0,
    },
  };
}

export function loadPlayerStats(): PlayerStats {
  try {
    const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return createInitialStats();
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    return {
      ...createInitialStats(),
      ...parsed,
      tierCounts: {
        ...createInitialStats().tierCounts,
        ...(parsed.tierCounts ?? {}),
      },
    };
  } catch {
    return createInitialStats();
  }
}

export function savePlayerStats(stats: PlayerStats): void {
  try {
    window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export function loadCompletedRun(editionNumber: number): CompletedDailyRun | null {
  try {
    const raw = window.localStorage.getItem(RUN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CompletedDailyRun;
    if (parsed.editionNumber !== editionNumber || !Array.isArray(parsed.results)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveCompletedRun(run: CompletedDailyRun): void {
  try {
    window.localStorage.setItem(RUN_STORAGE_KEY, JSON.stringify(run));
  } catch {
    // Ignore storage errors
  }
}

export function loadExtraPickCounts(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(PICKS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, number>;
  } catch {
    return {};
  }
}

export function recordLocalPick(entryId: string): Record<string, number> {
  const counts = loadExtraPickCounts();
  counts[entryId] = (counts[entryId] ?? 0) + 1;
  try {
    window.localStorage.setItem(PICKS_STORAGE_KEY, JSON.stringify(counts));
  } catch {
    // Ignore storage errors
  }
  return counts;
}

export function applyCompletedRunToStats(
  prevStats: PlayerStats,
  run: CompletedDailyRun,
  isPracticeReplay: boolean
): PlayerStats {
  const isUnlimited = run.editionNumber <= 0;

  if (!isUnlimited && isPracticeReplay && prevStats.lastCompletedEdition === run.editionNumber) {
    // Do not inflate daily streak or double-count gamesPlayed on practice replays,
    // but still update bestScore if beaten.
    return {
      ...prevStats,
      bestScore: Math.max(prevStats.bestScore, run.totalScore),
    };
  }

  const nextTierCounts: Record<TierId, number> = { ...prevStats.tierCounts };
  for (const r of run.results) {
    nextTierCounts[r.tier] = (nextTierCounts[r.tier] ?? 0) + 1;
  }

  if (isUnlimited) {
    return {
      ...prevStats,
      gamesPlayed: prevStats.gamesPlayed + 1,
      bestScore: Math.max(prevStats.bestScore, run.totalScore),
      totalPointsAccumulated: prevStats.totalPointsAccumulated + run.totalScore,
      tierCounts: nextTierCounts,
    };
  }

  const isConsecutive =
    prevStats.lastCompletedEdition === null ||
    run.editionNumber === prevStats.lastCompletedEdition + 1;
  const nextStreak =
    prevStats.lastCompletedEdition === run.editionNumber
      ? prevStats.currentStreak
      : isConsecutive
      ? prevStats.currentStreak + 1
      : 1;

  return {
    gamesPlayed: prevStats.gamesPlayed + 1,
    currentStreak: nextStreak,
    maxStreak: Math.max(prevStats.maxStreak, nextStreak),
    bestScore: Math.max(prevStats.bestScore, run.totalScore),
    totalPointsAccumulated: prevStats.totalPointsAccumulated + run.totalScore,
    lastCompletedEdition: run.editionNumber,
    tierCounts: nextTierCounts,
  };
}
