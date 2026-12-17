import { DAY_1_EDITION } from '../data/day1';
import { DAY_2_EDITION } from '../data/day2';
import { DAY_3_EDITION } from '../data/day3';
import { DailyEdition } from '../types/game';
import { draftDynamicEdition } from './dynamicCatalog';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// Edition #001 launched on 15 Dec 2026 IST -> 17 Dec 2026 IST is Edition #003
const EPOCH_IST_DAY_INDEX = Math.floor(Date.UTC(2026, 11, 15) / DAY_MS);

// Seed exclusions for curated editions #001–#003 so #004 never echoes recent prompts
const STATIC_EDITION_KEYS: Record<number, string[]> = {
  1: [
    'actor:Venkatesh',
    'composer:M. M. Keeravani',
    'letter:S',
    'studio:Geetha Arts',
    'char:brahmanandam',
    'year:2025',
    'remake:Tamil+Malayalam',
  ],
  2: [
    'actor:Nandamuri Balakrishna',
    'composer:Devi Sri Prasad',
    'letter:A',
    'studio:Sri Venkateswara Creations',
    'char:villains',
    'year:2024',
    'actor:Chiranjeevi',
  ],
  3: [
    'actor:Nagarjuna',
    'composer:Mani Sharma',
    'letter:M',
    'studio:Suresh Productions',
    'char:heroines',
    'year:2018',
    'director:K. Raghavendra Rao',
  ],
};

interface CachedDailyEntry {
  edition: DailyEdition;
  promptKeys: string[];
}

const dailyCache = new Map<number, CachedDailyEntry>();

function formatEditionCode(n: number): string {
  return `#${String(n).padStart(3, '0')}`;
}

function formatIstDateLabel(editionNumber: number): string {
  const utcDayMs = (EPOCH_IST_DAY_INDEX + (editionNumber - 1)) * DAY_MS;
  const dt = new Date(utcDayMs);
  const formatted = dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return `Edition ${formatEditionCode(editionNumber)} · ${formatted}`;
}

export function getIstEditionNumber(now: Date = new Date()): number {
  const istDayIndex = Math.floor((now.getTime() + IST_OFFSET_MS) / DAY_MS);
  return Math.max(1, istDayIndex - EPOCH_IST_DAY_INDEX + 1);
}

/**
 * Returns the DailyEdition for any edition number (1, 2, 3 are curated;
 * 4+ are drafted deterministically from the 8,754-film Master Catalog with
 * a 2-day rolling exclusion window so prompts never repeat back-to-back).
 */
export function getDailyEditionByNumber(editionNumber: number): DailyEdition {
  const safeNum = Math.max(1, Math.floor(editionNumber));
  if (safeNum === 1) return DAY_1_EDITION;
  if (safeNum === 2) return DAY_2_EDITION;
  if (safeNum === 3) return DAY_3_EDITION;

  const existing = dailyCache.get(safeNum);
  if (existing) return existing.edition;

  // Ensure prior days back to #004 are computed sequentially so exclusions match for all players
  for (let n = 4; n <= safeNum; n++) {
    if (dailyCache.has(n)) continue;

    const prev1Keys = n - 1 <= 3 ? STATIC_EDITION_KEYS[n - 1] ?? [] : dailyCache.get(n - 1)?.promptKeys ?? [];
    const prev2Keys = n - 2 <= 3 ? STATIC_EDITION_KEYS[n - 2] ?? [] : dailyCache.get(n - 2)?.promptKeys ?? [];
    const excludeKeys = [...prev2Keys, ...prev1Keys];

    const seed = `DAILY-${String(n).padStart(3, '0')}`;
    const drafted = draftDynamicEdition({ seed, excludeKeys });
    const editionCode = formatEditionCode(n);

    const edition: DailyEdition = {
      ...drafted.edition,
      editionNumber: n,
      editionCode,
      dateLabel: formatIstDateLabel(n),
    };

    dailyCache.set(n, { edition, promptKeys: drafted.promptKeys });
  }

  return dailyCache.get(safeNum)!.edition;
}

export function getActiveDailyEdition(now: Date = new Date()): DailyEdition {
  return getDailyEditionByNumber(getIstEditionNumber(now));
}
