import { AnswerEntry, RoundPrompt, TierId, TrapEntry } from '../types/game';
import { findDubbedFilmInCatalog, findMismatchReasonInCatalog } from './catalogEngine';
import {
  isFuzzyPhoneticMatch,
  normalizeBasic,
  normalizeTeluguPhonetic,
} from './phonetic';
import { calculateCalibratedScore } from './scoring';

export type EvaluationOutcome =
  | {
      valid: true;
      entry: AnswerEntry;
      score: number;
      tier: TierId;
    }
  | {
      valid: false;
      reason: string;
      isTrap: boolean;
    };

function getAllTerms(entry: AnswerEntry): string[] {
  return entry.aliases ? [entry.canonical, ...entry.aliases] : [entry.canonical];
}

function matchExactOrPhoneticEntry(query: string, prompt: RoundPrompt): AnswerEntry | null {
  const qBasic = normalizeBasic(query);
  const qPhonetic = normalizeTeluguPhonetic(query);
  if (!qBasic || !qPhonetic) return null;

  for (const entry of prompt.answers) {
    for (const term of getAllTerms(entry)) {
      if (normalizeBasic(term) === qBasic || normalizeTeluguPhonetic(term) === qPhonetic) {
        return entry;
      }
    }
  }
  return null;
}

function matchTrapList(query: string, traps: TrapEntry[]): TrapEntry | null {
  const qBasic = normalizeBasic(query);
  const qPhonetic = normalizeTeluguPhonetic(query);
  if (!qBasic || !qPhonetic) return null;

  for (const trap of traps) {
    for (const term of trap.terms) {
      const tBasic = normalizeBasic(term);
      const tPhonetic = normalizeTeluguPhonetic(term);
      if (qBasic === tBasic || qPhonetic === tPhonetic) {
        return trap;
      }
      if (qPhonetic.length >= 5 && tPhonetic.length >= 5) {
        const fuzzy = isFuzzyPhoneticMatch(query, term);
        if (fuzzy.matched && fuzzy.distance <= 1) {
          return trap;
        }
      }
    }
  }
  return null;
}

function matchFuzzyEntry(query: string, prompt: RoundPrompt): AnswerEntry | null {
  let bestEntry: AnswerEntry | null = null;
  let bestDistance = Infinity;

  for (const entry of prompt.answers) {
    for (const term of getAllTerms(entry)) {
      const result = isFuzzyPhoneticMatch(query, term);
      if (result.matched && result.distance < bestDistance) {
        bestDistance = result.distance;
        bestEntry = entry;
      }
    }
  }

  return bestEntry;
}

export function evaluateGuess(
  rawInput: string,
  prompt: RoundPrompt,
  globalTraps: TrapEntry[] = [],
  extraPickCounts?: Record<string, number>
): EvaluationOutcome {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      reason: 'Type an answer.',
      isTrap: false,
    };
  }

  // 1. Exact or Telugu-phonetic-exact match on valid answers (always wins)
  const exactEntry = matchExactOrPhoneticEntry(trimmed, prompt);
  if (exactEntry) {
    const { score, tier } = calculateCalibratedScore(exactEntry, prompt, extraPickCounts);
    return { valid: true, entry: exactEntry, score, tier };
  }

  // 2. Round-specific witty TFI traps
  const roundTrap = matchTrapList(trimmed, prompt.traps);
  if (roundTrap) {
    return { valid: false, reason: roundTrap.message, isTrap: true };
  }

  // 3. Curated global dubbed-film traps (sharp custom quips)
  const dubbedTrap = matchTrapList(trimmed, globalTraps);
  if (dubbedTrap) {
    return { valid: false, reason: dubbedTrap.message, isTrap: true };
  }

  // 4. Hard structural prompt constraints (e.g., one-word title starting with "S" or "A")
  if (prompt.constraints) {
    const cleaned = normalizeBasic(trimmed);
    const words = cleaned.split(' ').filter(Boolean);

    if (prompt.constraints.exactWords && words.length !== prompt.constraints.exactWords) {
      const n = prompt.constraints.exactWords;
      return {
        valid: false,
        reason: n === 1 ? 'One-word title only.' : `Needs exactly ${n} words.`,
        isTrap: true,
      };
    }

    if (prompt.constraints.minWords && words.length < prompt.constraints.minWords) {
      return {
        valid: false,
        reason: `Needs at least ${prompt.constraints.minWords} words.`,
        isTrap: true,
      };
    }

    if (prompt.constraints.maxWords && words.length > prompt.constraints.maxWords) {
      return {
        valid: false,
        reason:
          prompt.constraints.maxWords === 1
            ? 'One-word title only.'
            : `Max ${prompt.constraints.maxWords} words.`,
        isTrap: true,
      };
    }

    if (
      prompt.constraints.startsWith &&
      cleaned.length > 0 &&
      !cleaned.startsWith(prompt.constraints.startsWith.toLowerCase())
    ) {
      return {
        valid: false,
        reason: `Must start with "${prompt.constraints.startsWith.toUpperCase()}".`,
        isTrap: true,
      };
    }
  }

  // 5. Controlled Telugu phonetic fuzzy match for honest spelling variations
  const fuzzyEntry = matchFuzzyEntry(trimmed, prompt);
  if (fuzzyEntry) {
    const { score, tier } = calculateCalibratedScore(fuzzyEntry, prompt, extraPickCounts);
    return { valid: true, entry: fuzzyEntry, score, tier };
  }

  // 6. Comprehensive 5,250+ non-Telugu Indian film dubbed check (Tamil/Malayalam/Kannada/Hindi)
  const dubbedMatch = findDubbedFilmInCatalog(trimmed);
  if (dubbedMatch) {
    return {
      valid: false,
      reason: `${dubbedMatch.title} — not original Telugu.`,
      isTrap: true,
    };
  }

  // 7. Smart catalog mismatch reason when user names a real Telugu movie that doesn't fit the prompt
  if (prompt.catalogQuery) {
    const mismatchReason = findMismatchReasonInCatalog(trimmed, prompt.catalogQuery);
    if (mismatchReason) {
      return {
        valid: false,
        reason: mismatchReason,
        isTrap: true,
      };
    }
  }

  // 8. Miss — keep clock running and let them retry!
  return {
    valid: false,
    reason: prompt.genericMissHint,
    isTrap: false,
  };
}
