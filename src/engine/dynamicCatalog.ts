import { QuestionBankEntry } from '../types/catalog';
import { DailyEdition, RoundPrompt } from '../types/game';
import {
  buildRoundFromQuestion,
  getPartyReadyQuestions,
  getQuestionBank,
  getQuestionBankStats,
  getQuestionsByReelSlot,
} from './questionBank';

export { getPartyReadyQuestions, getQuestionBank, getQuestionBankStats };

function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: string): () => number {
  let state = hashSeed(seed) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface WeightedSubTypeBucket {
  subType: string;
  weight: number;
  preferCasual?: boolean;
}

/**
 * Balanced sub-type weights per reel slot so every 7-reel run feels hand-curated:
 * - Reels 01–03 stay casual-friendly (Modern Stars, Starting Letter/Length, Genres/Settings)
 * - Reels 04–05 bring playful Title Twists and Plot Hooks/Hero Roles (100% movie titles)
 * - Reels 06–07 escalate into Modern Eras/Milestones and Casting/Remakes/Top Directors
 */
const SLOT_WEIGHTS: Record<1 | 2 | 3 | 4 | 5 | 6 | 7, WeightedSubTypeBucket[]> = {
  1: [
    { subType: 'lead-hero', weight: 0.52, preferCasual: true },
    { subType: 'lead-heroine', weight: 0.28, preferCasual: true },
    { subType: 'scene-stealer', weight: 0.2, preferCasual: true },
  ],
  2: [
    { subType: 'starting-letter', weight: 0.78 },
    { subType: 'title-length', weight: 0.22 },
  ],
  3: [
    { subType: 'genre', weight: 0.72, preferCasual: true },
    { subType: 'setting', weight: 0.28 },
  ],
  4: [
    { subType: 'title-word', weight: 0.8 },
    { subType: 'title-pattern', weight: 0.2 },
  ],
  5: [
    { subType: 'hero-role', weight: 0.45 },
    { subType: 'story-hook', weight: 0.55 },
  ],
  6: [
    { subType: 'era-window', weight: 0.48 },
    { subType: 'milestone', weight: 0.52 },
  ],
  7: [
    { subType: 'casting-twist', weight: 0.42 },
    { subType: 'remake', weight: 0.23 },
    { subType: 'director', weight: 0.35, preferCasual: true },
  ],
};

function pickBucketOrder(
  buckets: WeightedSubTypeBucket[],
  rng: () => number
): WeightedSubTypeBucket[] {
  const remaining = [...buckets];
  const ordered: WeightedSubTypeBucket[] = [];

  while (remaining.length > 0) {
    const totalW = remaining.reduce((sum, b) => sum + b.weight, 0);
    let roll = rng() * totalW;
    let chosenIdx = 0;
    for (let i = 0; i < remaining.length; i++) {
      roll -= remaining[i].weight;
      if (roll <= 0) {
        chosenIdx = i;
        break;
      }
    }
    ordered.push(remaining.splice(chosenIdx, 1)[0]);
  }

  return ordered;
}

function pickFromSlot(
  slot: 1 | 2 | 3 | 4 | 5 | 6 | 7,
  rng: () => number,
  excludeKeys: Set<string>
): { entry: QuestionBankEntry; round: RoundPrompt } | null {
  const allSlotEntries = getQuestionsByReelSlot(slot);
  const orderedBuckets = pickBucketOrder(SLOT_WEIGHTS[slot], rng);

  // Try preferred weighted sub-types first (avoiding excluded keys), then allow fallback across slot
  for (const allowExcluded of [false, true]) {
    for (const bucket of orderedBuckets) {
      let candidates = allSlotEntries.filter(
        (e) => e.subType === bucket.subType && (allowExcluded || !excludeKeys.has(e.key))
      );
      if (candidates.length === 0) continue;

      // Bias casual-friendly slots toward 'casual' entries ~70% of the time when available
      if (bucket.preferCasual && rng() < 0.7) {
        const casualOnly = candidates.filter((c) => c.difficulty === 'casual');
        if (casualOnly.length > 0) {
          candidates = casualOnly;
        }
      }

      const shuffled = shuffleWithRng(candidates, rng);
      for (const entry of shuffled) {
        const round = buildRoundFromQuestion(entry, slot);
        if (round) {
          return { entry, round };
        }
      }
    }
  }

  // Final safety pass over any remaining entry in this slot
  for (const entry of shuffleWithRng(allSlotEntries, rng)) {
    const round = buildRoundFromQuestion(entry, slot);
    if (round) return { entry, round };
  }

  return null;
}

export function createRandomReelSeed(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `RL-${code}`;
}

export interface DraftEditionOptions {
  seed?: string;
  excludeKeys?: string[];
}

/**
 * Dynamically drafts a balanced 7-reel Telugu cinema edition from the unified
 * Puffer-Party-ready Question Bank (~240+ pure movie-title prompts).
 */
export function draftDynamicEdition(options: DraftEditionOptions = {}): {
  edition: DailyEdition;
  seed: string;
  promptKeys: string[];
} {
  const seed = (options.seed || createRandomReelSeed()).trim().toUpperCase();
  const rng = createRng(seed);
  const exclude = new Set(options.excludeKeys ?? []);

  const rounds: RoundPrompt[] = [];
  const promptKeys: string[] = [];

  const slots: Array<1 | 2 | 3 | 4 | 5 | 6 | 7> = [1, 2, 3, 4, 5, 6, 7];

  for (const slot of slots) {
    const picked = pickFromSlot(slot, rng, exclude);
    if (picked) {
      exclude.add(picked.entry.key);
      promptKeys.push(picked.entry.key);
      rounds.push(picked.round);
    }
  }

  return {
    seed,
    promptKeys,
    edition: {
      editionNumber: 0,
      editionCode: `#${seed}`,
      dateLabel: `Unlimited Reel · ${seed}`,
      rounds,
    },
  };
}

export function getDynamicCatalogPoolStats(): {
  totalTemplates: number;
  byCategory: Record<string, number>;
} {
  const stats = getQuestionBankStats();
  return {
    totalTemplates: stats.totalQuestions,
    byCategory: stats.bySection,
  };
}
