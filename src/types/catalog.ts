import { PromptConstraints } from './game';

export interface CompactCatalogFilm {
  id: string;
  title: string;
  year?: number;
  aliases?: string[];
  popularity: number;
  pickCount: number;
  cast?: number[];
  directors?: number[];
  composers?: number[];
  studios?: number[];
  remakeOfLangs?: string[];
}

export interface CompactDubbedFilm {
  title: string;
  lang: string;
  aliases?: string[];
}

export interface MasterCatalogData {
  version: number;
  generatedAt: string;
  people: string[];
  studios: string[];
  films: CompactCatalogFilm[];
  dubbedFilms: CompactDubbedFilm[];
}

export interface CatalogRoundQuery {
  actor?: string;
  composer?: string;
  director?: string;
  studio?: string;
  year?: number;
  yearRange?: [number, number];
  remakeOfLangs?: string[];
  titleIncludesAny?: string[];
  hasNumberInTitle?: boolean;
  isSequel?: boolean;
  exactWords?: number;
  minWords?: number;
  /** Curated canonical Telugu film titles hydrated against masterCatalog.json for exact aliases, years & rarity scores */
  curatedTitles?: string[];
  constraints?: PromptConstraints;
}

export type QuestionSectionId =
  | 'modern-stars'
  | 'alphabet-length'
  | 'genres-settings'
  | 'title-play'
  | 'plot-roles'
  | 'eras-milestones'
  | 'casting-directors';

export type QuestionDifficulty = 'casual' | 'standard' | 'banisa';

export interface QuestionBankEntry {
  key: string;
  section: QuestionSectionId;
  /** Solo 7-reel slot (1–7) */
  reelSlot: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  /** Sub-type bucket for balanced drafting across solo & multiplayer sessions */
  subType: string;
  category: string;
  shortLabel: string;
  prompt: string;
  placeholder: string;
  difficulty: QuestionDifficulty;
  query: CatalogRoundQuery;
  constraints?: PromptConstraints;
  traps?: { terms: string[]; message: string }[];
  genericMissHint: string;
  /** Minimum answer threshold to qualify as a valid prompt */
  minAnswers?: number;
}


