import masterCatalogRaw from '../data/masterCatalog.json';
import {
  CatalogRoundQuery,
  CompactCatalogFilm,
  CompactDubbedFilm,
  MasterCatalogData,
} from '../types/catalog';
import { AnswerEntry, DailyEdition } from '../types/game';
import { normalizeBasic, normalizeTeluguPhonetic } from './phonetic';

const catalog = masterCatalogRaw as MasterCatalogData;

// Pre-build O(1) lookup indices for people, studios, dubbed films, and Telugu films
const personNameToIds = new Map<string, number[]>();
catalog.people.forEach((name, idx) => {
  const key = name.toLowerCase();
  const list = personNameToIds.get(key);
  if (list) list.push(idx);
  else personNameToIds.set(key, [idx]);
});

const studioNameToId = new Map<string, number>();
catalog.studios.forEach((name, idx) => {
  studioNameToId.set(name.toLowerCase(), idx);
});

const dubbedBasicIndex = new Map<string, CompactDubbedFilm>();
const dubbedPhoneticIndex = new Map<string, CompactDubbedFilm>();

for (const dub of catalog.dubbedFilms) {
  const terms = dub.aliases ? [dub.title, ...dub.aliases] : [dub.title];
  for (const term of terms) {
    const b = normalizeBasic(term);
    const p = normalizeTeluguPhonetic(term);
    if (b && !dubbedBasicIndex.has(b)) dubbedBasicIndex.set(b, dub);
    if (p && !dubbedPhoneticIndex.has(p)) dubbedPhoneticIndex.set(p, dub);
  }
}

// Canonical spelling aliases present across scraped Telugu cinema records
const PERSON_NAME_ALIASES: Record<string, string[]> = {
  'thaman s': ['thaman s', 'es.es. thaman'],
  'jagapathi babu': ['jagapathi babu', 'jagapati babu'],
  'k. viswanath': ['k. viswanath', 'kasinathuni viswanath'],
  'ram gopal varma': ['ram gopal varma', 'raam gopaal varma'],
  'srinu vaitla': ['srinu vaitla', 'shreenu vaitla'],
  brahmanandam: ['brahmanandam', 'brahmaanandam'],
  'prakash raj': ['prakash raj', 'prakaash raaj'],
  'rajendra prasad': ['rajendra prasad', 'raajendra prasaad'],
  'anushka shetty': ['anushka shetty', 'anushka', 'anushka shetti'],
  samantha: ['samantha', 'samantha ruth prabhu', 'samantha akkineni'],
  'jr. ntr': ['jr. ntr', 'n. t. rama rao jr', 'jooniyar en.ti.aar'],
  'nandamuri balakrishna': ['nandamuri balakrishna', 'nandamuri bala krishna'],
  nagarjuna: ['nagarjuna', 'akkineni naagaarjuna'],
  'pawan kalyan': ['pawan kalyan', 'pavan kalyaan'],
  'ram charan': ['ram charan', 'ram charan teja'],
  'ravi teja': ['ravi teja', 'ravi theja'],
  'naga chaitanya': ['naga chaitanya', 'akkineni naga chaitanya'],
  'ram pothineni': ['ram pothineni'],
  nithiin: ['nithiin', 'nitin'],
  gopichand: ['gopichand', 'tottempudi gopichand'],
  srikanth: ['srikanth', 'meka srikanth'],
  sunil: ['sunil', 'suneel'],
  'sai dharam tej': ['sai dharam tej', 'sai durgha tej'],
  'nandamuri kalyan ram': ['nandamuri kalyan ram', 'kalyan ram'],
  'manchu vishnu': ['vishnu manchu', 'manchu vishnu'],
  'manchu manoj': ['manoj manchu', 'manchu manoj'],
  'mohan babu': ['mohan babu', 'mohan baabu'],
  naresh: ['naresh', 'vijaya naresh'],
  tarun: ['tarun', 'tarun kumar'],
  'tamannaah bhatia': ['tamannaah bhatia', 'tamannaah', 'tamanna'],
  'kajal aggarwal': ['kajal aggarwal', 'kajal'],
  'rashmika mandanna': ['rashmika mandanna', 'rashmika'],
  'shriya saran': ['shriya saran', 'shriyaa saran', 'shriyaa sharan', 'shriya', 'shriyaa'],
  trisha: ['trisha', 'trisha krishnan'],
  "ileana d'cruz": ["ileana d'cruz", 'ileana'],
  'rakul preet singh': ['rakul preet singh', 'rakul preet'],
  'raashii khanna': ['raashii khanna', 'raashi khanna'],
  "genelia d'souza": ["genelia d'souza", 'genelia'],
  'bhumika chawla': ['bhumika chawla', 'bhumika'],
  'charmme kaur': ['charmme kaur', 'charmi kaur', 'charmi', 'charmme'],
  'ramya krishna': ['ramya krishna', 'ramya krishnan'],
  soundarya: ['soundarya', 'saundarya'],
  simran: ['simran', 'simran bagga'],
  roja: ['roja', 'roja selvamani'],
  ali: ['ali', 'aalee'],
  'kota srinivasa rao': ['kota srinivasa rao', 'kota shreenivaasaraavu'],
  'tanikella bharani': ['tanikella bharani', 'thanikella bharani'],
  'm. s. narayana': ['m. s. narayana', 'ms narayana', 'em.es.naaraayana'],
  priyadarshi: ['priyadarshi', 'priyadarshi pulikonda'],
  'k. chakravarthy': ['k. chakravarthy', 'chakravarthy'],
  ghantasala: ['ghantasala', 'ghantasala venkateswara rao'],
  satyam: ['satyam', 'chellapilla satyam'],
  'v. madhusudhana rao': ['v. madhusudhana rao', 'v. madhusudhan rao'],
  't. rama rao': ['t. rama rao', 'tatineni rama rao'],
  jandhyala: ['jandhyala', 'jandhyala subramanya sastry'],
  'kodi ramakrishna': ['kodi ramakrishna', 'kodi raamakrushna'],
  'dasari narayana rao': ['dasari narayana rao', 'dasari yoganand'],
  'tharun bhascker': ['tharun bhascker', 'tharun bhascker dhaassyam'],
  'boyapati srinu': ['boyapati srinu', 'boyapati sreenu'],
};

const STUDIO_NAME_ALIASES: Record<string, string[]> = {
  'sri venkateswara creations': ['sri venkateswara creations', 'shree venkateshvara kriyeshans'],
  'people media factory': ['people media factory', 'peepul meediyaa phyaaktaree'],
  'haarika & hassine creations': ['haarika & hassine creations', 'haarika & haasini kriyeshans'],
  '14 reels entertainment': ['14 reels entertainment', '14 reels entartainment', '14 reels plus'],
};

function resolvePersonIds(name: string): number[] {
  const key = name.toLowerCase();
  const variants = PERSON_NAME_ALIASES[key] ?? [key];
  const ids: number[] = [];
  for (const variant of variants) {
    const matched = personNameToIds.get(variant);
    if (matched) ids.push(...matched);
  }
  return ids;
}

function resolveStudioIds(name: string): number[] {
  const key = name.toLowerCase();
  const variants = STUDIO_NAME_ALIASES[key] ?? [key];
  const ids: number[] = [];
  for (const variant of variants) {
    const id = studioNameToId.get(variant);
    if (id != null) ids.push(id);
  }
  return ids;
}

// Explicit ghost-duplicate film IDs from scraped records -> canonical blockbuster parent ID
const GHOST_DUPLICATE_PARENTS: Record<string, string> = {
  'baahubali-the-conclusion-2017': 'baahubali-2-the-conclusion-2017',
  'baahubali-da-bigining-2015': 'baahubali-the-beginning-2015',
  'duvvada-jagannadham-2017': 'dj-duvvada-jagannadham-2017',
  'pushpa-2021': 'pushpa-the-rise-2021',
  'pushpa-2-di-rool-2024': 'pushpa-2-the-rule-2024',
  'devara-2024': 'devara-part-1-2024',
  'drushyam-2-the-resumption-2021': 'drushyam-2-2021',
  'skanda-the-attacker-2023': 'skanda-2023',
  'f2-2019': 'f2-fun-and-frustration-2019',
  'sr-kalyanamandapam-2021': 'sr-kalyanamandapam-est-1975-2021',
  'abbaigaru-1993': 'abbayigaru-1993',
  'naa-peru-soorya-naa-illu-indiyaa-2018': 'naa-peru-surya-2018',
};

// Build deduplicated film list sorted highest-popularity first, folding ghost duplicates
// and same-year alias collisions onto their canonical higher-popularity parent film.
const sortedFilmsByPop: CompactCatalogFilm[] = (() => {
  const rawSorted = [...catalog.films].sort((a, b) => b.popularity - a.popularity);
  const byId = new Map<string, CompactCatalogFilm>();
  const kept: CompactCatalogFilm[] = [];
  const sameYearKeyToParent = new Map<string, CompactCatalogFilm>();

  const foldIntoParent = (parent: CompactCatalogFilm, ghost: CompactCatalogFilm) => {
    const merged = new Set<string>([
      ...(parent.aliases ?? []),
      ghost.title,
      ...(ghost.aliases ?? []),
    ]);
    merged.delete(parent.title);
    parent.aliases = Array.from(merged);
  };

  for (const raw of rawSorted) {
    const explicitParentId = GHOST_DUPLICATE_PARENTS[raw.id];
    if (explicitParentId) {
      const parent = byId.get(explicitParentId);
      if (parent) {
        foldIntoParent(parent, raw);
      }
      continue;
    }

    const titleBasic = normalizeBasic(raw.title);
    const titlePhonetic = normalizeTeluguPhonetic(raw.title);
    if (raw.year && titleBasic) {
      const sameYearBasic = `${raw.year}:${titleBasic}`;
      const sameYearPhon = `${raw.year}:${titlePhonetic}`;
      const existingParent =
        sameYearKeyToParent.get(sameYearBasic) || sameYearKeyToParent.get(sameYearPhon);
      if (existingParent && existingParent.popularity - raw.popularity >= 0.2) {
        foldIntoParent(existingParent, raw);
        continue;
      }
    }

    const clone: CompactCatalogFilm = {
      ...raw,
      ...(raw.aliases ? { aliases: [...raw.aliases] } : {}),
    };
    byId.set(clone.id, clone);
    kept.push(clone);

    if (clone.year) {
      const terms = clone.aliases ? [clone.title, ...clone.aliases] : [clone.title];
      for (const term of terms) {
        const b = normalizeBasic(term);
        const p = normalizeTeluguPhonetic(term);
        if (b && !sameYearKeyToParent.has(`${clone.year}:${b}`)) {
          sameYearKeyToParent.set(`${clone.year}:${b}`, clone);
        }
        if (p && !sameYearKeyToParent.has(`${clone.year}:${p}`)) {
          sameYearKeyToParent.set(`${clone.year}:${p}`, clone);
        }
      }
    }
  }

  return kept;
})();

// Keep highest-popularity film per normalized key for O(1) mismatch explanation & fast seeding
const filmBasicIndex = new Map<string, CompactCatalogFilm>();
const filmPhoneticIndex = new Map<string, CompactCatalogFilm>();
const catalogByPhonetic = new Map<string, CompactCatalogFilm[]>();

for (const film of sortedFilmsByPop) {
  const titlePhonetic = normalizeTeluguPhonetic(film.title);
  if (titlePhonetic) {
    const list = catalogByPhonetic.get(titlePhonetic);
    if (list) {
      list.push(film);
    } else {
      catalogByPhonetic.set(titlePhonetic, [film]);
    }
  }

  const terms = film.aliases ? [film.title, ...film.aliases] : [film.title];
  for (const term of terms) {
    const b = normalizeBasic(term);
    const p = normalizeTeluguPhonetic(term);
    if (b && !filmBasicIndex.has(b)) filmBasicIndex.set(b, film);
    if (p && !filmPhoneticIndex.has(p)) filmPhoneticIndex.set(p, film);
  }
}

const queryResultCache = new Map<string, AnswerEntry[]>();

function filmMatchesQuery(film: CompactCatalogFilm, query: CatalogRoundQuery): boolean {
  if (query.actor) {
    const pids = resolvePersonIds(query.actor);
    if (pids.length === 0 || !film.cast?.some((id) => pids.includes(id))) return false;
  }

  if (query.composer) {
    const pids = resolvePersonIds(query.composer);
    if (pids.length === 0 || !film.composers?.some((id) => pids.includes(id))) return false;
  }

  if (query.director) {
    const pids = resolvePersonIds(query.director);
    if (pids.length === 0 || !film.directors?.some((id) => pids.includes(id))) return false;
  }

  if (query.studio) {
    const sids = resolveStudioIds(query.studio);
    if (sids.length === 0 || !film.studios?.some((id) => sids.includes(id))) return false;
  }

  if (query.year !== undefined) {
    if (film.year !== query.year) return false;
  }

  if (query.yearRange) {
    const [minY, maxY] = query.yearRange;
    if (!film.year || film.year < minY || film.year > maxY) return false;
  }

  if (query.remakeOfLangs && query.remakeOfLangs.length > 0) {
    if (!film.remakeOfLangs?.some((l) => query.remakeOfLangs!.includes(l))) {
      return false;
    }
  }

  if (query.titleIncludesAny && query.titleIncludesAny.length > 0) {
    const cleaned = normalizeBasic(film.title);
    const words = cleaned.split(' ').filter(Boolean);
    const matchedWord = query.titleIncludesAny.some((kw) =>
      words.includes(kw.toLowerCase())
    );
    if (!matchedWord) return false;
  }

  if (query.hasNumberInTitle) {
    if (!/\d/.test(film.title)) return false;
  }

  if (query.isSequel) {
    const titleLower = film.title.toLowerCase();
    const isSeq =
      /(\b2\b|\b3\b|\b4\b|\bii\b|\biii\b|part\s*2|part\s*two|chapter\s*2|returns|again|square|reloaded|\bf3\b|kathanayakudu|mahanayakudu|rakshasudu\s*2|tillu\s*square|hit.*second|hit.*third)/i.test(
        titleLower
      );
    if (!isSeq) return false;
  }

  if (query.exactWords !== undefined) {
    const words = normalizeBasic(film.title).split(' ').filter(Boolean);
    if (words.length !== query.exactWords) return false;
  }

  if (query.minWords !== undefined) {
    const words = normalizeBasic(film.title).split(' ').filter(Boolean);
    if (words.length < query.minWords) return false;
  }

  if (query.constraints) {
    const cleaned = normalizeBasic(film.title);
    const words = cleaned.split(' ').filter(Boolean);
    if (query.constraints.exactWords && words.length !== query.constraints.exactWords) {
      return false;
    }
    if (query.constraints.minWords && words.length < query.constraints.minWords) {
      return false;
    }
    if (query.constraints.maxWords && words.length > query.constraints.maxWords) {
      return false;
    }
    if (
      query.constraints.startsWith &&
      !cleaned.startsWith(query.constraints.startsWith.toLowerCase())
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Combines curated round entries (preserving explicit IDs, acronyms, and extra aliases)
 * with all qualifying films from the 8,700+ film Master Telugu Cinema Catalog,
 * applying the catalog's data-driven internet-signal popularity & pickCount formula.
 */
export function buildRoundAnswersFromCatalog(
  query: CatalogRoundQuery,
  curatedSeeds: AnswerEntry[] = []
): AnswerEntry[] {
  const cacheKey = curatedSeeds.length === 0 ? JSON.stringify(query) : null;
  if (cacheKey && queryResultCache.has(cacheKey)) {
    return queryResultCache.get(cacheKey)!;
  }

  const byTitleKey = new Map<string, AnswerEntry>();

  // 1. Seed curated answers first so explicit IDs, acronyms, and subtitles are preserved
  for (const seed of curatedSeeds) {
    const key = normalizeTeluguPhonetic(seed.canonical);
    if (key) byTitleKey.set(key, { ...seed });
  }

  // Apply formula-computed popularity & pickCount onto curated film seeds when matched in catalog
  for (const existing of byTitleKey.values()) {
    const key = normalizeTeluguPhonetic(existing.canonical);
    const candidates = catalogByPhonetic.get(key);
    if (!candidates || candidates.length === 0) continue;
    const matched =
      (existing.year && candidates.find((c) => c.year === existing.year)) || candidates[0];
    if (matched) {
      existing.baselinePopularity = matched.popularity;
      existing.pickCount = matched.pickCount;
      if (!existing.year && matched.year) existing.year = matched.year;
    }
  }

  // 2. If query defines curatedTitles (genres, plot hooks, hero roles, milestones, casting twists),
  // hydrate each curated film directly from the 8,754-film catalog so aliases, years & rarity scores are exact.
  if (query.curatedTitles && query.curatedTitles.length > 0) {
    for (let i = 0; i < query.curatedTitles.length; i++) {
      const rawTitle = query.curatedTitles[i];
      const b = normalizeBasic(rawTitle);
      const p = normalizeTeluguPhonetic(rawTitle);
      if (!p) continue;

      const matched =
        (b && filmBasicIndex.get(b)) ||
        (p && filmPhoneticIndex.get(p)) ||
        catalogByPhonetic.get(p)?.[0];

      const key = matched ? normalizeTeluguPhonetic(matched.title) : p;
      if (!key || byTitleKey.has(key)) continue;

      if (matched) {
        byTitleKey.set(key, {
          id: `cat-${matched.id}`,
          canonical: matched.title,
          ...(matched.year ? { year: matched.year } : {}),
          ...(matched.aliases ? { aliases: matched.aliases } : {}),
          baselinePopularity: matched.popularity,
          pickCount: matched.pickCount,
        });
      } else {
        // Fallback for brand-new or alternate-spelled Telugu films not yet in JSON snapshot
        const fallbackPop = Math.max(0.28, Math.min(0.84, 0.78 - (i / Math.max(1, query.curatedTitles.length)) * 0.48));
        byTitleKey.set(key, {
          id: `cur-${b.replace(/\s+/g, '-')}`,
          canonical: rawTitle,
          baselinePopularity: Number(fallbackPop.toFixed(2)),
          pickCount: Math.max(8, Math.round(fallbackPop * 240)),
        });
      }
    }

    const curatedResult = Array.from(byTitleKey.values()).sort(
      (a, b) => b.baselinePopularity - a.baselinePopularity
    );
    if (cacheKey) {
      queryResultCache.set(cacheKey, curatedResult);
    }
    return curatedResult;
  }

  // 3. Append every qualifying catalog film not already in curatedSeeds (highest popularity first)
  for (const film of sortedFilmsByPop) {
    if (!filmMatchesQuery(film, query)) continue;

    const key = normalizeTeluguPhonetic(film.title);
    if (!key) continue;

    const existing = byTitleKey.get(key);
    if (existing) {
      // Merge extra catalog aliases onto curated seed
      if (film.aliases && film.aliases.length > 0) {
        const merged = new Set([...(existing.aliases ?? []), ...film.aliases]);
        existing.aliases = Array.from(merged);
      }
      continue;
    }

    byTitleKey.set(key, {
      id: `cat-${film.id}`,
      canonical: film.title,
      ...(film.year ? { year: film.year } : {}),
      ...(film.aliases ? { aliases: film.aliases } : {}),
      baselinePopularity: film.popularity,
      pickCount: film.pickCount,
    });
  }

  const result = Array.from(byTitleKey.values());
  if (cacheKey) {
    queryResultCache.set(cacheKey, result);
  }
  return result;
}

/**
 * O(1) lookup across 5,250+ non-Telugu Indian films (Tamil, Malayalam, Kannada, Hindi)
 * including Telugu dubbed titles like Aparichitudu, Robo, Bichagadu, KGF, Kantara.
 */
export function findDubbedFilmInCatalog(rawInput: string): CompactDubbedFilm | null {
  const b = normalizeBasic(rawInput);
  if (b && filmBasicIndex.has(b)) {
    return null;
  }
  const p = normalizeTeluguPhonetic(rawInput);
  if (p && p.length >= 4 && filmPhoneticIndex.has(p)) {
    return null;
  }
  if (b && dubbedBasicIndex.has(b)) {
    return dubbedBasicIndex.get(b)!;
  }
  if (p && p.length >= 4 && dubbedPhoneticIndex.has(p)) {
    return dubbedPhoneticIndex.get(p)!;
  }
  return null;
}

/**
 * When a player enters a real Telugu film from the master catalog that doesn't match
 * the active round's filter, return a crisp, non-spoiler inline explanation.
 */
export function findMismatchReasonInCatalog(
  rawInput: string,
  query?: CatalogRoundQuery
): string | null {
  if (!query) return null;

  const b = normalizeBasic(rawInput);
  const p = normalizeTeluguPhonetic(rawInput);
  const film = (b && filmBasicIndex.get(b)) || (p && p.length >= 4 && filmPhoneticIndex.get(p));
  if (!film) return null;

  const yrLabel = film.year ? ` (${film.year})` : '';

  if (query.year !== undefined && film.year && film.year !== query.year) {
    return `${film.title}${yrLabel} — ${query.year} releases only.`;
  }
  if (query.yearRange && film.year && (film.year < query.yearRange[0] || film.year > query.yearRange[1])) {
    return `${film.title}${yrLabel} — ${query.yearRange[0]}–${query.yearRange[1]} releases only.`;
  }
  if (query.titleIncludesAny && query.titleIncludesAny.length > 0) {
    const sample = query.titleIncludesAny
      .slice(0, 3)
      .map((w) => `"${w[0].toUpperCase()}${w.slice(1)}"`)
      .join(' / ');
    return `${film.title}${yrLabel} — needs ${sample} in the title.`;
  }
  if (query.hasNumberInTitle) {
    return `${film.title}${yrLabel} — no number in the title.`;
  }
  if (query.isSequel) {
    return `${film.title}${yrLabel} — not a sequel.`;
  }
  if (query.actor) {
    return `${film.title}${yrLabel} — doesn’t star ${query.actor}.`;
  }
  if (query.composer) {
    const actualComp = film.composers?.[0] != null ? catalog.people[film.composers[0]] : null;
    if (actualComp && actualComp.toLowerCase() !== query.composer.toLowerCase()) {
      return `${film.title}${yrLabel} — music by ${actualComp}.`;
    }
    return `${film.title}${yrLabel} — not scored by ${query.composer}.`;
  }
  if (query.director) {
    const actualDir = film.directors?.[0] != null ? catalog.people[film.directors[0]] : null;
    if (actualDir && actualDir.toLowerCase() !== query.director.toLowerCase()) {
      return `${film.title}${yrLabel} — directed by ${actualDir}.`;
    }
    return `${film.title}${yrLabel} — not directed by ${query.director}.`;
  }
  if (query.studio) {
    const actualStudio = film.studios?.[0] != null ? catalog.studios[film.studios[0]] : null;
    if (actualStudio && actualStudio.toLowerCase() !== query.studio.toLowerCase()) {
      return `${film.title}${yrLabel} — produced by ${actualStudio}.`;
    }
    return `${film.title}${yrLabel} — not a ${query.studio} film.`;
  }
  if (query.remakeOfLangs && query.remakeOfLangs.length > 0) {
    const actualLang = film.remakeOfLangs?.[0];
    if (actualLang && !query.remakeOfLangs.includes(actualLang)) {
      return `${film.title}${yrLabel} — ${actualLang} remake, not ${query.remakeOfLangs.join('/')}.`;
    }
    return `${film.title}${yrLabel} — original Telugu, not a remake.`;
  }

  if (query.exactWords !== undefined) {
    const wc = normalizeBasic(film.title).split(' ').filter(Boolean).length;
    if (wc !== query.exactWords) {
      return `${film.title}${yrLabel} — ${query.exactWords === 1 ? 'one-word titles only.' : `needs exactly ${query.exactWords} words.`}`;
    }
  }
  if (query.minWords !== undefined) {
    const wc = normalizeBasic(film.title).split(' ').filter(Boolean).length;
    if (wc < query.minWords) {
      return `${film.title}${yrLabel} — needs at least ${query.minWords} words.`;
    }
  }
  if (query.curatedTitles && query.curatedTitles.length > 0) {
    return null;
  }

  return null;
}

export function hydrateEditionWithCatalog(edition: DailyEdition): DailyEdition {
  return {
    ...edition,
    rounds: edition.rounds.map((round) =>
      round.catalogQuery
        ? {
            ...round,
            answers: buildRoundAnswersFromCatalog(round.catalogQuery, round.answers),
          }
        : round
    ),
  };
}

export function getMasterCatalogStats(): {
  teluguFilms: number;
  dubbedFilms: number;
  people: number;
  studios: number;
} {
  return {
    teluguFilms: catalog.films.length,
    dubbedFilms: catalog.dubbedFilms.length,
    people: catalog.people.length,
    studios: catalog.studios.length,
  };
}
