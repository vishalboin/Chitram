import { CatalogRoundQuery } from './catalog';

export type TierId = 'assam' | 'routine' | 'cinephile' | 'cult' | 'banisa';

export interface TierMeta {
  id: TierId;
  label: string;
  emoji: string;
  color: string;
  minScore: number;
  maxScore: number;
  tagline: string;
}

export interface AnswerEntry {
  id: string;
  canonical: string;
  year?: number;
  subtitle?: string; // e.g., film name for a character, or original film for remake
  aliases?: string[];
  /**
   * 0.0 (completely obscure) -> 1.0 (universal household blockbuster).
   * Anchors 70% of the final score so household hits never land in Banisa.
   */
  baselinePopularity: number;
  /** Seeded live community pick count for Edition Day 1 */
  pickCount: number;
}

export interface TrapEntry {
  terms: string[];
  message: string;
}

export interface PromptConstraints {
  startsWith?: string;
  maxWords?: number;
  minWords?: number;
  exactWords?: number;
}

export interface RoundPrompt {
  id: string;
  roundNumber: number;
  category: string;
  prompt: string;
  shortLabel: string;
  placeholder: string;
  mostObviousPick: string;
  maxTier: Exclude<TierId, 'assam'>;
  constraints?: PromptConstraints;
  catalogQuery?: CatalogRoundQuery;
  answers: AnswerEntry[];
  traps: TrapEntry[];
  genericMissHint: string;
}

export interface DailyEdition {
  editionNumber: number;
  editionCode: string;
  dateLabel: string;
  rounds: RoundPrompt[];
}

export interface RoundResult {
  roundNumber: number;
  promptId: string;
  shortLabel: string;
  prompt: string;
  status: 'answered' | 'timeout' | 'skipped';
  userInput: string;
  matchedAnswer?: AnswerEntry;
  score: number;
  tier: TierId;
  timeRemainingMs: number;
  mostObviousPick: string;
  attempts: number;
}

export interface CompletedDailyRun {
  editionNumber: number;
  completedAtIso: string;
  totalScore: number;
  archivalCut: boolean;
  results: RoundResult[];
}

export interface PlayerStats {
  gamesPlayed: number;
  currentStreak: number;
  maxStreak: number;
  bestScore: number;
  totalPointsAccumulated: number;
  lastCompletedEdition: number | null;
  tierCounts: Record<TierId, number>;
}

export type GamePhase = 'title' | 'countdown' | 'playing' | 'reveal' | 'summary';

