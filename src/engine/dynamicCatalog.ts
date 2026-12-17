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

/**
 * Household Telugu stars — every regular Telugu moviegoer can immediately name 2–5 hits,
 * while true cinephiles & banisas can dig up early/cult/forgotten deep cuts.
 */
const LEAD_STARS: Array<{ name: string; label: string; aliases?: string[] }> = [
  { name: 'Chiranjeevi', label: 'Chiranjeevi', aliases: ['megastar', 'chiru'] },
  { name: 'Nandamuri Balakrishna', label: 'Nandamuri Balakrishna', aliases: ['balayya', 'nbk', 'natasimham'] },
  { name: 'Nagarjuna', label: 'Nagarjuna Akkineni', aliases: ['nag', 'yuva samrat'] },
  { name: 'Venkatesh', label: 'Venkatesh Daggubati', aliases: ['venky', 'victory venkatesh'] },
  { name: 'Mahesh Babu', label: 'Mahesh Babu', aliases: ['superstar', 'prince', 'mb'] },
  { name: 'Pawan Kalyan', label: 'Pawan Kalyan', aliases: ['pk', 'power star', 'pspk'] },
  { name: 'Allu Arjun', label: 'Allu Arjun', aliases: ['bunny', 'icon star', 'aa'] },
  { name: 'Prabhas', label: 'Prabhas', aliases: ['rebel star', 'darling'] },
  { name: 'Jr. NTR', label: 'Jr. NTR', aliases: ['tarak', 'young tiger', 'ntr'] },
  { name: 'Ram Charan', label: 'Ram Charan', aliases: ['mega power star', 'global star'] },
  { name: 'Ravi Teja', label: 'Ravi Teja', aliases: ['mass maharaja'] },
  { name: 'Nani', label: 'Nani', aliases: ['natural star'] },
  { name: 'Vijay Deverakonda', label: 'Vijay Deverakonda', aliases: ['rowdy', 'vd'] },
  { name: 'Naga Chaitanya', label: 'Naga Chaitanya', aliases: ['chay'] },
  { name: 'Ram Pothineni', label: 'Ram Pothineni', aliases: ['rapo'] },
  { name: 'Rajendra Prasad', label: 'Rajendra Prasad', aliases: ['nata kireeti'] },
  { name: 'Jagapathi Babu', label: 'Jagapathi Babu', aliases: ['jaggu bhai'] },
  { name: 'Sharwanand', label: 'Sharwanand', aliases: ['sharwa'] },
  { name: 'Nithiin', label: 'Nithiin', aliases: ['nitin'] },
  { name: 'Gopichand', label: 'Gopichand', aliases: ['macho star'] },
  { name: 'Anushka Shetty', label: 'Anushka Shetty', aliases: ['sweety', 'anushka'] },
  { name: 'Samantha', label: 'Samantha Ruth Prabhu', aliases: ['sam', 'samantha'] },
  { name: 'Kajal Aggarwal', label: 'Kajal Aggarwal', aliases: ['kajal'] },
  { name: 'Tamannaah Bhatia', label: 'Tamannaah Bhatia', aliases: ['tamannaah', 'tamanna'] },
  { name: 'Rashmika Mandanna', label: 'Rashmika Mandanna', aliases: ['rashmika'] },
  { name: 'Soundarya', label: 'Soundarya', aliases: ['soundarya'] },
  { name: 'Vijayashanti', label: 'Vijayashanti', aliases: ['lady amitabh'] },
  { name: 'N. T. Rama Rao', label: 'N. T. Rama Rao (Sr. NTR)', aliases: ['sr ntr', 'anna garu'] },
  { name: 'Akkineni Nageswara Rao', label: 'Akkineni Nageswara Rao (ANR)', aliases: ['anr', 'nageswara rao'] },
  { name: 'Krishna', label: 'Superstar Krishna', aliases: ['ghattamaneni krishna', 'superstar krishna'] },
  { name: 'Prakash Raj', label: 'Prakash Raj', aliases: ['prakash raj'] },
  { name: 'Brahmanandam', label: 'Brahmanandam', aliases: ['brahmi', 'hasya brahma'] },
];

/**
 * Mainstream Telugu music directors with widely known chartbusters.
 * Excludes niche/archival-only composers like Vidyasagar or S. Rajeswara Rao.
 */
const COMPOSERS: Array<{ name: string; label: string; rival: string; rivalFilms: string[] }> = [
  { name: 'Devi Sri Prasad', label: 'Devi Sri Prasad (DSP)', rival: 'Thaman S', rivalFilms: ['ala vaikunthapurramuloo', 'dookudu', 'akhanda'] },
  { name: 'Thaman S', label: 'Thaman S', rival: 'Devi Sri Prasad', rivalFilms: ['pushpa', 'rangasthalam', 'bommarillu'] },
  { name: 'M. M. Keeravani', label: 'M. M. Keeravani', rival: 'Mani Sharma', rivalFilms: ['pokiri', 'athadu', 'okkadu'] },
  { name: 'Mani Sharma', label: 'Mani Sharma', rival: 'Devi Sri Prasad', rivalFilms: ['pushpa', 'rangasthalam', 'arya'] },
  { name: 'Mickey J. Meyer', label: 'Mickey J. Meyer', rival: 'Devi Sri Prasad', rivalFilms: ['arya', 'pushpa', 'rangasthalam'] },
  { name: 'Anup Rubens', label: 'Anup Rubens', rival: 'Devi Sri Prasad', rivalFilms: ['srimanthudu', 'mirchi'] },
  { name: 'Koti', label: 'Koti', rival: 'Mani Sharma', rivalFilms: ['pokiri', 'athadu', 'khaleja'] },
  { name: 'Chakri', label: 'Chakri', rival: 'Devi Sri Prasad', rivalFilms: ['arya', 'varsham', 'jalsa'] },
  { name: 'Ilaiyaraaja', label: 'Ilaiyaraaja', rival: 'M. M. Keeravani', rivalFilms: ['rrr', 'baahubali', 'magadheera'] },
  { name: 'R. P. Patnaik', label: 'R. P. Patnaik', rival: 'Devi Sri Prasad', rivalFilms: ['arya', 'bommarillu'] },
  { name: 'Gopi Sundar', label: 'Gopi Sundar', rival: 'Thaman S', rivalFilms: ['ala vaikunthapurramuloo', 'akhanda'] },
  { name: 'Bheems Ceciroleo', label: 'Bheems Ceciroleo', rival: 'Thaman S', rivalFilms: ['guntur kaaram', 'akhanda'] },
  { name: 'Vivek Sagar', label: 'Vivek Sagar', rival: 'Thaman S', rivalFilms: ['dookudu', 'akhanda'] },
];

/**
 * Household Telugu directors where every moviegoer immediately knows multiple hits.
 */
const DIRECTORS: Array<{ name: string; label: string }> = [
  { name: 'S. S. Rajamouli', label: 'S. S. Rajamouli' },
  { name: 'Trivikram Srinivas', label: 'Trivikram Srinivas' },
  { name: 'Sukumar', label: 'Sukumar' },
  { name: 'Puri Jagannadh', label: 'Puri Jagannadh' },
  { name: 'Koratala Siva', label: 'Koratala Siva' },
  { name: 'Boyapati Srinu', label: 'Boyapati Srinu' },
  { name: 'Anil Ravipudi', label: 'Anil Ravipudi' },
  { name: 'Harish Shankar', label: 'Harish Shankar' },
  { name: 'Srinu Vaitla', label: 'Srinu Vaitla' },
  { name: 'Sekhar Kammula', label: 'Sekhar Kammula' },
  { name: 'Surender Reddy', label: 'Surender Reddy' },
  { name: 'V. V. Vinayak', label: 'V. V. Vinayak' },
  { name: 'K. Raghavendra Rao', label: 'K. Raghavendra Rao' },
  { name: 'K. Viswanath', label: 'K. Viswanath' },
  { name: 'Jandhyala', label: 'Jandhyala' },
  { name: 'Ram Gopal Varma', label: 'Ram Gopal Varma' },
  { name: 'Krish Jagarlamudi', label: 'Krish Jagarlamudi' },
  { name: 'Maruthi', label: 'Maruthi' },
  { name: 'Teja', label: 'Teja' },
  { name: 'E. V. V. Satyanarayana', label: 'E. V. V. Satyanarayana' },
  { name: 'Kodi Ramakrishna', label: 'Kodi Ramakrishna' },
  { name: 'Dasari Narayana Rao', label: 'Dasari Narayana Rao' },
  { name: 'B. Gopal', label: 'B. Gopal' },
];

const ONE_WORD_LETTERS = ['A', 'B', 'D', 'G', 'J', 'K', 'M', 'P', 'R', 'S', 'T', 'V'];

/**
 * Fun, crowd-pleasing Title Themes that replace obscure production-studio trivia.
 */
const TITLE_THEMES: Array<{
  key: string;
  shortLabel: string;
  prompt: string;
  placeholder: string;
  query: CatalogRoundQuery;
  genericMissHint: string;
}> = [
  {
    key: 'theme:prema-love',
    shortLabel: '"Prema / Love" Title',
    prompt: 'Name a Telugu movie with "Prema" or "Love" in the title.',
    placeholder: 'e.g., Tholi Prema, 100% Love…',
    query: { titleIncludesAny: ['prema', 'love'] },
    genericMissHint: 'Title must contain the word "Prema" or "Love" — try another romance hit!',
  },
  {
    key: 'theme:number',
    shortLabel: 'Number in Title',
    prompt: 'Name a Telugu movie with a number in the title (e.g. Pushpa 2, RX 100).',
    placeholder: 'e.g., Baahubali 2, 100% Love…',
    query: { hasNumberInTitle: true },
    genericMissHint: 'Title needs a number in it (e.g., Pushpa 2, 100% Love, RX 100)!',
  },
  {
    key: 'theme:sequel',
    shortLabel: 'Telugu Sequel',
    prompt: 'Name a Telugu sequel or Part 2 movie (e.g. Pushpa 2, Tillu Square).',
    placeholder: 'e.g., Baahubali 2, F3, Kick 2…',
    query: { isSequel: true },
    genericMissHint: 'Needs to be an original Telugu sequel / Part 2 — try another!',
  },
  {
    key: 'theme:reddy-raju-naidu',
    shortLabel: 'Reddy / Raju / Naidu',
    prompt: 'Name a Telugu movie with "Reddy", "Raju", or "Naidu" in the title.',
    placeholder: 'e.g., Arjun Reddy, Bobbili Raja…',
    query: { titleIncludesAny: ['reddy', 'raju', 'naidu', 'rao'] },
    genericMissHint: 'Title must include Reddy, Raju, Naidu, or Rao!',
  },
  {
    key: 'theme:family-title',
    shortLabel: 'Family Word Title',
    prompt: 'Name a Telugu movie with a family word in the title (Nanna, Amma, Mama, Alludu, Mogudu).',
    placeholder: 'e.g., Hi Nanna, Venky Mama…',
    query: { titleIncludesAny: ['nanna', 'amma', 'mama', 'alludu', 'mogudu', 'thammudu', 'anna', 'annayya', 'pellam'] },
    genericMissHint: 'Title needs a family word like Nanna, Amma, Mama, Alludu, or Mogudu!',
  },
  {
    key: 'theme:pelli-kalyanam',
    shortLabel: '"Pelli / Kalyanam" Title',
    prompt: 'Name a Telugu movie with "Pelli" or "Kalyanam" in the title.',
    placeholder: 'e.g., Pelli Choopulu, Pelli Sandadi…',
    query: { titleIncludesAny: ['pelli', 'kalyanam'] },
    genericMissHint: 'Title must contain "Pelli" or "Kalyanam"!',
  },
];

/**
 * Broad, approachable Telugu cinema eras/decades (instead of pinpoint single-year trivia).
 */
const DECADE_ERAS: Array<{
  key: string;
  shortLabel: string;
  prompt: string;
  placeholder: string;
  yearRange: [number, number];
}> = [
  {
    key: 'era:2020s',
    shortLabel: '2020s Era (2020–25)',
    prompt: 'Name a Telugu movie from the 2020s (2020–2025).',
    placeholder: 'Type any 2020–2025 Telugu movie…',
    yearRange: [2020, 2025],
  },
  {
    key: 'era:2010s',
    shortLabel: '2010s Era (2010–19)',
    prompt: 'Name a Telugu movie from the 2010s (2010–2019).',
    placeholder: 'Type any 2010–2019 Telugu movie…',
    yearRange: [2010, 2019],
  },
  {
    key: 'era:2000s',
    shortLabel: '2000s Era (2000–09)',
    prompt: 'Name a Telugu movie from the 2000s (2000–2009).',
    placeholder: 'Type any 2000–2009 Telugu movie…',
    yearRange: [2000, 2009],
  },
  {
    key: 'era:1990s',
    shortLabel: '1990s Era (1990–99)',
    prompt: 'Name a Telugu movie from the 1990s (1990–1999).',
    placeholder: 'Type any 1990–1999 Telugu movie…',
    yearRange: [1990, 1999],
  },
];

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
];

// Build categorized prompt templates once
interface CategorizedPool {
  actors: DynamicPromptTemplate[];
  composers: DynamicPromptTemplate[];
  letters: DynamicPromptTemplate[];
  themes: DynamicPromptTemplate[];
  wildcards: DynamicPromptTemplate[];
  eras: DynamicPromptTemplate[];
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
    traps: star.aliases
      ? [
          {
            terms: [star.name.toLowerCase(), ...star.aliases],
            message: `Name the movie title, not ${star.name}’s name or title!`,
          },
        ]
      : [],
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
        message: `Name a movie they scored, not ${c.name}’s name!`,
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

  const themes: DynamicPromptTemplate[] = TITLE_THEMES.map((t) => ({
    key: t.key,
    category: 'Title Theme',
    shortLabel: t.shortLabel,
    prompt: t.prompt,
    placeholder: t.placeholder,
    query: t.query,
    genericMissHint: t.genericMissHint,
    traps: [],
  }));

  const eras: DynamicPromptTemplate[] = DECADE_ERAS.map((e) => ({
    key: e.key,
    category: 'Cinema Era',
    shortLabel: e.shortLabel,
    prompt: e.prompt,
    placeholder: e.placeholder,
    query: { yearRange: e.yearRange },
    genericMissHint: `Not recognized as a ${e.yearRange[0]}–${e.yearRange[1]} Telugu film — try another title from that decade!`,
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
        message: `Name a film they directed, not ${d.name}’s name!`,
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

  cachedPool = { actors, composers, letters, themes, wildcards, eras, directors };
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
  minAnswers = 7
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
    const maxTier: RoundPrompt['maxTier'] = answers.length >= 25 ? 'banisa' : 'cult';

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
 * Dynamically drafts a complete, crowd-friendly 7-reel Telugu cinema edition straight
 * from the 8,754-film Master Catalog. Every round is chosen so regular Telugu
 * moviegoers immediately know multiple answers, while rare deep cuts earn top points.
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

  // 7 balanced, crowd-accessible slots (No obscure single-years, studios, or rare composers)
  const slotPools: Array<{ templates: DynamicPromptTemplate[]; minAnswers: number }> = [
    { templates: pool.actors, minAnswers: 14 },
    { templates: pool.composers, minAnswers: 24 },
    { templates: pool.letters, minAnswers: 45 },
    { templates: pool.themes, minAnswers: 40 },
    { templates: pool.wildcards, minAnswers: 30 },
    { templates: pool.eras, minAnswers: 100 },
    { templates: pool.directors, minAnswers: 7 },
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
    themes: pool.themes.length,
    wildcards: pool.wildcards.length,
    eras: pool.eras.length,
    directors: pool.directors.length,
  };
  const totalTemplates = Object.values(byCategory).reduce((a, b) => a + b, 0);
  return { totalTemplates, byCategory };
}
