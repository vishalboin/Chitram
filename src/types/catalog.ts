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
  constraints?: PromptConstraints;
}

