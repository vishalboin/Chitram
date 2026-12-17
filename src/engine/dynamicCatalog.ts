import { CatalogRoundQuery } from '../types/catalog';
import { DailyEdition, RoundPrompt, TrapEntry } from '../types/game';
import { buildRoundAnswersFromCatalog } from './catalogEngine';
import { DAY_1_EDITION } from '../data/day1';
import { DAY_2_EDITION } from '../data/day2';
import { DAY_3_EDITION } from '../data/day3';

interface DynamicPromptTemplate {
  key: string;
  category: string;
  shortLabel: string;
  prompt: string;
  placeholder: string;
  query?: CatalogRoundQuery;
  constraints?: { startsWith?: string; maxWords?: number };
  traps?: TrapEntry[];
  genericMissHint: string;
  /** Optional pre-built curated round (e.g., iconic comedy/villain/heroine character pools) */
  curatedRound?: RoundPrompt;
}

const LEAD_STARS: Array<{ name: string; label: string; aliases?: string[]; altTrap?: string }> = [
  { name: 'Chiranjeevi', label: 'Chiranjeevi', aliases: ['megastar', 'chiru'], altTrap: 'Balakrishna' },
  { name: 'Nandamuri Balakrishna', label: 'Nandamuri Balakrishna', aliases: ['balayya', 'nbk', 'natasimham'], altTrap: 'Chiranjeevi' },
  { name: 'Nagarjuna', label: 'Nagarjuna Akkineni', aliases: ['nag', 'yuva samrat'], altTrap: 'Venkatesh' },
  { name: 'Venkatesh', label: 'Venkatesh Daggubati', aliases: ['venky', 'victory venkatesh'], altTrap: 'Nagarjuna' },
  { name: 'Mahesh Babu', label: 'Mahesh Babu', aliases: ['superstar', 'prince', 'mb'], altTrap: 'Pawan Kalyan' },
  { name: 'Pawan Kalyan', label: 'Pawan Kalyan', aliases: ['pk', 'power star', 'pspk'], altTrap: 'Mahesh Babu' },
  { name: 'Allu Arjun', label: 'Allu Arjun', aliases: ['bunny', 'icon star', 'aa'], altTrap: 'Ram Charan' },
  { name: 'Prabhas', label: 'Prabhas', aliases: ['rebel star', 'darling'], altTrap: 'Allu Arjun' },
  { name: 'Jr. NTR', label: 'Jr. NTR', aliases: ['tarak', 'young tiger', 'ntr'], altTrap: 'Ram Charan' },
  { name: 'Ravi Teja', label: 'Ravi Teja', aliases: ['mass maharaja'], altTrap: 'Gopichand' },
  { name: 'Nani', label: 'Nani', aliases: ['natural star'], altTrap: 'Sharwanand' },
  { name: 'Rajendra Prasad', label: 'Rajendra Prasad', aliases: ['nata kireeti'], altTrap: 'Naresh' },
  { name: 'Jagapathi Babu', label: 'Jagapathi Babu', aliases: ['jaggu bhai'], altTrap: 'Srikanth' },
  { name: 'Srikanth', label: 'Meka Srikanth', aliases: ['srikanth'], altTrap: 'Jagapathi Babu' },
  { name: 'Allari Naresh', label: 'Allari Naresh', aliases: ['allari naresh'], altTrap: 'Sunil' },
  { name: 'N. T. Rama Rao', label: 'N. T. Rama Rao (Sr. NTR)', aliases: ['sr ntr', 'anna garu', 'viswa vikhyatha'], altTrap: 'ANR' },
  { name: 'Akkineni Nageswara Rao', label: 'Akkineni Nageswara Rao (ANR)', aliases: ['anr', 'nageswara rao'], altTrap: 'Sr. NTR' },
  { name: 'Krishna', label: 'Superstar Krishna', aliases: ['ghattamaneni krishna', 'superstar krishna'], altTrap: 'Sobhan Babu' },
  { name: 'Sobhan Babu', label: 'Sobhan Babu', aliases: ['soban babu', 'nata bhushana'], altTrap: 'Krishna' },
  { name: 'Krishnam Raju', label: 'Krishnam Raju', aliases: ['rebel star krishnam raju'], altTrap: 'N. T. Rama Rao' },
  { name: 'Mohan Babu', label: 'Mohan Babu', aliases: ['collection king'], altTrap: 'Chiranjeevi' },
  { name: 'Anushka Shetty', label: 'Anushka Shetty', aliases: ['sweety', 'anushka'], altTrap: 'Samantha' },
  { name: 'Samantha', label: 'Samantha Ruth Prabhu', aliases: ['sam', 'samantha'], altTrap: 'Anushka Shetty' },
  { name: 'Soundarya', label: 'Soundarya', aliases: ['soundarya'], altTrap: 'Vijayashanti' },
  { name: 'Vijayashanti', label: 'Vijayashanti', aliases: ['lady amitabh'], altTrap: 'Soundarya' },
  { name: 'Sharwanand', label: 'Sharwanand', aliases: ['sharwa'], altTrap: 'Nani' },
  { name: 'Nithiin', label: 'Nithiin', aliases: ['nitin'], altTrap: 'Ram Pothineni' },
  { name: 'Gopichand', label: 'Gopichand', aliases: ['macho star'], altTrap: 'Ravi Teja' },
  { name: 'Sunil', label: 'Sunil', aliases: ['sunil'], altTrap: 'Allari Naresh' },
  { name: 'Suman', label: 'Suman', aliases: ['suman'], altTrap: 'Bhanu Chander' },
  { name: 'Prakash Raj', label: 'Prakash Raj', aliases: ['prakash raj'], altTrap: 'Kota Srinivasa Rao' },
  { name: 'Brahmanandam', label: 'Brahmanandam', aliases: ['brahmi', 'hasya brahma'], altTrap: 'Ali' },
];

const COMPOSERS: Array<{ name: string; label: string; rival: string; rivalFilms: string[] }> = [
  { name: 'Mani Sharma', label: 'Mani Sharma', rival: 'Devi Sri Prasad', rivalFilms: ['pushpa', 'rangasthalam', 'arya'] },
  { name: 'M. M. Keeravani', label: 'M. M. Keeravani', rival: 'Mani Sharma', rivalFilms: ['pokiri', 'athadu', 'okkadu'] },
  { name: 'Devi Sri Prasad', label: 'Devi Sri Prasad', rival: 'Thaman S', rivalFilms: ['ala vaikunthapurramuloo', 'dookudu', 'akhanda'] },
  { name: 'Thaman S', label: 'Thaman S', rival: 'Devi Sri Prasad', rivalFilms: ['pushpa', 'rangasthalam', 'bommarillu'] },
  { name: 'Ilaiyaraaja', label: 'Ilaiyaraaja', rival: 'M. M. Keeravani', rivalFilms: ['rrr', 'baahubali', 'magadheera'] },
  { name: 'Koti', label: 'Koti', rival: 'Mani Sharma', rivalFilms: ['pokiri', 'athadu', 'khaleja'] },
  { name: 'Chakri', label: 'Chakri', rival: 'Devi Sri Prasad', rivalFilms: ['arya', 'varsham', 'jalsa'] },
  { name: 'K. Chakravarthy', label: 'K. Chakravarthy', rival: 'Ilaiyaraaja', rivalFilms: ['geethanjali', 'shiva', 'swathi muthyam'] },
  { name: 'Vandemataram Srinivas', label: 'Vandemataram Srinivas', rival: 'Mani Sharma', rivalFilms: ['indra', 'okkadu'] },
  { name: 'Anup Rubens', label: 'Anup Rubens', rival: 'Devi Sri Prasad', rivalFilms: ['srimanthudu', 'mirchi'] },
  { name: 'K. V. Mahadevan', label: 'K. V. Mahadevan', rival: 'Ilaiyaraaja', rivalFilms: ['geethanjali', 'sagaram'] },
  { name: 'Ghantasala', label: 'Ghantasala', rival: 'K. V. Mahadevan', rivalFilms: ['sankarabharanam', 'vetagadu'] },
  { name: 'S. Rajeswara Rao', label: 'S. Rajeswara Rao', rival: 'K. V. Mahadevan', rivalFilms: ['adavi ramudu'] },
  { name: 'Sai Karthik', label: 'Sai Karthik', rival: 'Thaman S', rivalFilms: ['dookudu', 'race gurram'] },
  { name: 'Vidyasagar', label: 'Vidyasagar', rival: 'Mani Sharma', rivalFilms: ['pokiri', 'athadu'] },
];

const DIRECTORS: Array<{ name: string; label: string }> = [
  { name: 'K. Raghavendra Rao', label: 'K. Raghavendra Rao' },
  { name: 'Dasari Narayana Rao', label: 'Dasari Narayana Rao' },
  { name: 'Kodi Ramakrishna', label: 'Kodi Ramakrishna' },
  { name: 'A. Kodandarami Reddy', label: 'A. Kodandarami Reddy' },
  { name: 'E. V. V. Satyanarayana', label: 'E. V. V. Satyanarayana' },
  { name: 'K. Viswanath', label: 'K. Viswanath' },
  { name: 'S. V. Krishna Reddy', label: 'S. V. Krishna Reddy' },
  { name: 'Ram Gopal Varma', label: 'Ram Gopal Varma' },
  { name: 'Puri Jagannadh', label: 'Puri Jagannadh' },
  { name: 'Krishna Vamsi', label: 'Krishna Vamsi' },
  { name: 'Vamsy', label: 'Vamsy' },
  { name: 'Bapu', label: 'Bapu' },
  { name: 'Jandhyala', label: 'Jandhyala' },
  { name: 'Srinu Vaitla', label: 'Srinu Vaitla' },
  { name: 'B. Gopal', label: 'B. Gopal' },
  { name: 'Singeetam Srinivasa Rao', label: 'Singeetam Srinivasa Rao' },
  { name: 'S. S. Rajamouli', label: 'S. S. Rajamouli' },
  { name: 'Trivikram Srinivas', label: 'Trivikram Srinivas' },
];

const STUDIOS: Array<{ name: string; label: string }> = [
  { name: 'Suresh Productions', label: 'Suresh Productions' },
  { name: 'Geetha Arts', label: 'Geetha Arts' },
  { name: 'Sri Venkateswara Creations', label: 'Sri Venkateswara Creations (Dil Raju)' },
  { name: 'Annapurna Studios', label: 'Annapurna Studios' },
  { name: 'Vyjayanthi Movies', label: 'Vyjayanthi Movies' },
  { name: 'Mythri Movie Makers', label: 'Mythri Movie Makers' },
  { name: 'People Media Factory', label: 'People Media Factory' },
  { name: 'Sithara Entertainments', label: 'Sithara Entertainments' },
  { name: 'UV Creations', label: 'UV Creations' },
];

const ONE_WORD_LETTERS = ['A', 'B', 'D', 'G', 'J', 'K', 'M', 'N', 'P', 'R', 'S', 'V'];

const REMAKE_PROMPTS: Array<{ langs: string[]; label: string; prompt: string }> = [
  {
    langs: ['Tamil', 'Malayalam'],
    label: 'Tamil/Malayalam Remake',
    prompt: 'Name a Telugu movie that is a remake of a Tamil or Malayalam film.',
  },
  {
    langs: ['Tamil'],
    label: 'Tamil Remake',
    prompt: 'Name a Telugu movie that is a remake of a Tamil film.',
  },
  {
    langs: ['Hindi'],
    label: 'Hindi Remake',
    prompt: 'Name a Telugu movie that is a remake of a Hindi film.',
  },
  {
    langs: ['Malayalam', 'Kannada'],
    label: 'Malayalam/Kannada Remake',
    prompt: 'Name a Telugu movie that is a remake of a Malayalam or Kannada film.',
  },
];

// Eligible release years (1990–2025, every year verified to have 45+ to 337 Telugu films)
const RELEASE_YEARS: number[] = Array.from({ length: 36 }, (_, i) => 2025 - i);

// Build categorized prompt templates once
interface CategorizedPool {
  actors: DynamicPromptTemplate[];
  composers: DynamicPromptTemplate[];
  letters: DynamicPromptTemplate[];
  studios: DynamicPromptTemplate[];
  wildcards: DynamicPromptTemplate[];
  years: DynamicPromptTemplate[];
  directors: DynamicPromptTemplate[];
}

let cachedPool: CategorizedPool | null = null;

function getCategorizedPool(): CategorizedPool {
  if (cachedPool) return cachedPool;

  const actors: DynamicPromptTemplate[] = LEAD_STARS.map((star) => ({
    key: `actor:${star.name}`,
    category: 'Lead Filmography',
    shortLabel: `${star.name} Movie`,
    prompt: `Name a Telugu movie starring ${star.label}.`,
    placeholder: `Type a ${star.name} movie…`,
    query: { actor: star.name },
    genericMissHint: `Not recognized as a ${star.name} Telugu film — check spelling or try another title!`,
    traps: [
      ...(star.aliases
        ? [
            {
              terms: [star.name.toLowerCase(), ...star.aliases],
              message: `Name the movie title, not ${star.name}’s name or title!`,
            },
          ]
        : []),
    ],
  }));

  const composers: DynamicPromptTemplate[] = COMPOSERS.map((c) => ({
    key: `composer:${c.name}`,
    category: 'Musical Discography',
    shortLabel: `${c.name} Album`,
    prompt: `Name a Telugu movie with music by ${c.label}.`,
    placeholder: `Type a ${c.name} soundtrack…`,
    query: { composer: c.name },
    genericMissHint: `Not recognized as a ${c.name} Telugu soundtrack — try another album!`,
    traps: [
      {
        terms: [c.name.toLowerCase()],
        message: `Name a movie he scored, not ${c.name}’s name!`,
      },
      {
        terms: c.rivalFilms,
        message: `That soundtrack is ${c.rival}, not ${c.name}!`,
      },
    ],
  }));

  const letters: DynamicPromptTemplate[] = ONE_WORD_LETTERS.map((letter) => ({
    key: `letter:${letter}`,
    category: 'Title Constraint',
    shortLabel: `One-Word "${letter}"`,
    prompt: `Name a one-word Telugu movie title starting with "${letter}".`,
    placeholder: `One word starting with ${letter}…`,
    constraints: { startsWith: letter.toLowerCase(), maxWords: 1 },
    query: { constraints: { startsWith: letter.toLowerCase(), maxWords: 1 } },
    genericMissHint: `Not a recognized one-word Telugu movie starting with "${letter}" — try another!`,
    traps: [],
  }));

  const studios: DynamicPromptTemplate[] = STUDIOS.map((s) => ({
    key: `studio:${s.name}`,
    category: 'Studio Vault',
    shortLabel: s.name,
    prompt: `Name a Telugu movie produced by ${s.label}.`,
    placeholder: `Type a ${s.name} film…`,
    query: { studio: s.name },
    genericMissHint: `Not found in the ${s.name} banner vault — try another production!`,
    traps: [
      {
        terms: [s.name.toLowerCase()],
        message: `Name a movie produced by the banner, not ${s.name} itself!`,
      },
    ],
  }));

  const years: DynamicPromptTemplate[] = RELEASE_YEARS.map((yr) => ({
    key: `year:${yr}`,
    category: 'Release Year',
    shortLabel: `${yr} Release`,
    prompt: `Name a Telugu movie released in ${yr}.`,
    placeholder: `Type a ${yr} Telugu movie…`,
    query: { year: yr },
    genericMissHint: `Not a recognized ${yr} Telugu theatrical release — check the release year!`,
    traps: [],
  }));

  const directors: DynamicPromptTemplate[] = DIRECTORS.map((d) => ({
    key: `director:${d.name}`,
    category: 'Director Filmography',
    shortLabel: d.name,
    prompt: `Name a Telugu movie directed by ${d.label}.`,
    placeholder: `Type a ${d.name} film…`,
    query: { director: d.name },
    genericMissHint: `Not recognized as a ${d.name} directorial — try another film!`,
    traps: [
      {
        terms: [d.name.toLowerCase()],
        message: `Name a film he directed, not ${d.name}’s name!`,
      },
    ],
  }));

  const wildcards: DynamicPromptTemplate[] = [
    ...REMAKE_PROMPTS.map((r) => ({
      key: `remake:${r.langs.join('+')}`,
      category: 'Remake Radar',
      shortLabel: r.label,
      prompt: r.prompt,
      placeholder: 'Type the Telugu remake title…',
      query: { remakeOfLangs: r.langs },
      genericMissHint: `Not recognized as a Telugu remake from ${r.langs.join('/')} — try another!`,
      traps: [],
    })),
    {
      key: 'char:brahmanandam',
      category: DAY_1_EDITION.rounds[4].category,
      shortLabel: DAY_1_EDITION.rounds[4].shortLabel,
      prompt: DAY_1_EDITION.rounds[4].prompt,
      placeholder: DAY_1_EDITION.rounds[4].placeholder,
      genericMissHint: DAY_1_EDITION.rounds[4].genericMissHint,
      curatedRound: DAY_1_EDITION.rounds[4],
    },
    {
      key: 'char:villains',
      category: DAY_2_EDITION.rounds[4].category,
      shortLabel: DAY_2_EDITION.rounds[4].shortLabel,
      prompt: DAY_2_EDITION.rounds[4].prompt,
      placeholder: DAY_2_EDITION.rounds[4].placeholder,
      genericMissHint: DAY_2_EDITION.rounds[4].genericMissHint,
      curatedRound: DAY_2_EDITION.rounds[4],
    },
    {
      key: 'char:heroines',
      category: DAY_3_EDITION.rounds[4].category,
      shortLabel: DAY_3_EDITION.rounds[4].shortLabel,
      prompt: DAY_3_EDITION.rounds[4].prompt,
      placeholder: DAY_3_EDITION.rounds[4].placeholder,
      genericMissHint: DAY_3_EDITION.rounds[4].genericMissHint,
      curatedRound: DAY_3_EDITION.rounds[4],
    },
  ];

  cachedPool = { actors, composers, letters, studios, wildcards, years, directors };
  return cachedPool;
}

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

function pickFromPool(
  templates: DynamicPromptTemplate[],
  rng: () => number,
  excludeKeys: Set<string>,
  minAnswers = 22
): { template: DynamicPromptTemplate; round: Omit<RoundPrompt, 'roundNumber'> } | null {
  const candidates = templates.filter((t) => !excludeKeys.has(t.key));
  const pool = candidates.length > 0 ? candidates : templates;

  // Shuffle indices deterministically
  const indices = pool.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  for (const idx of indices) {
    const tpl = pool[idx];
    if (tpl.curatedRound) {
      return {
        template: tpl,
        round: {
          ...tpl.curatedRound,
          id: `dyn-${tpl.key}`,
        },
      };
    }

    if (!tpl.query) continue;
    const answers = buildRoundAnswersFromCatalog(tpl.query);
    if (answers.length < minAnswers) continue;

    // Sort highest-popularity first so mostObviousPick is exact
    const topPick = answers[0]?.canonical ?? 'Unknown';
    const maxTier: RoundPrompt['maxTier'] = answers.length >= 42 ? 'banisa' : 'cult';

    return {
      template: tpl,
      round: {
        id: `dyn-${tpl.key}`,
        category: tpl.category,
        shortLabel: tpl.shortLabel,
        prompt: tpl.prompt,
        placeholder: tpl.placeholder,
        mostObviousPick: topPick,
        maxTier,
        ...(tpl.constraints ? { constraints: tpl.constraints } : {}),
        catalogQuery: tpl.query,
        answers,
        traps: tpl.traps ?? [],
        genericMissHint: tpl.genericMissHint,
      },
    };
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
 * Dynamically drafts a complete, balanced 7-reel Telugu cinema edition straight
 * from the 8,754-film Master Catalog in < 5ms. Deterministic by seed so any
 * Reel Code (?reel=RL-XXXXX) creates identical prompts for party play.
 */
export function draftDynamicEdition(options: DraftEditionOptions = {}): {
  edition: DailyEdition;
  seed: string;
  promptKeys: string[];
} {
  const seed = (options.seed || createRandomReelSeed()).trim().toUpperCase();
  const rng = createRng(seed);
  const pool = getCategorizedPool();
  const exclude = new Set(options.excludeKeys ?? []);

  // 7 balanced slots matching Chitram's signature rhythm
  const slotPools: Array<{ templates: DynamicPromptTemplate[]; minAnswers: number }> = [
    { templates: pool.actors, minAnswers: 28 },
    { templates: pool.composers, minAnswers: 35 },
    { templates: pool.letters, minAnswers: 45 },
    { templates: pool.studios, minAnswers: 22 },
    { templates: pool.wildcards, minAnswers: 35 },
    { templates: pool.years, minAnswers: 40 },
    { templates: pool.directors, minAnswers: 14 },
  ];

  const rounds: RoundPrompt[] = [];
  const promptKeys: string[] = [];

  slotPools.forEach((slot, idx) => {
    const picked = pickFromPool(slot.templates, rng, exclude, slot.minAnswers);
    if (picked) {
      exclude.add(picked.template.key);
      promptKeys.push(picked.template.key);
      rounds.push({
        ...picked.round,
        roundNumber: idx + 1,
      });
    } else {
      // Guaranteed fallback to curated round if every template was excluded
      const fallback = DAY_3_EDITION.rounds[idx];
      rounds.push({ ...fallback, roundNumber: idx + 1 });
    }
  });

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
  const pool = getCategorizedPool();
  const byCategory = {
    actors: pool.actors.length,
    composers: pool.composers.length,
    letters: pool.letters.length,
    studios: pool.studios.length,
    wildcards: pool.wildcards.length,
    years: pool.years.length,
    directors: pool.directors.length,
  };
  const totalTemplates = Object.values(byCategory).reduce((a, b) => a + b, 0);
  return { totalTemplates, byCategory };
}
