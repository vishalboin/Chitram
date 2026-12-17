import { TierId } from './game';

export type ArenaPropTheme = 'reel-burn';

export type BoxOfficeAvatarId =
  | 'trailer-cut'
  | 'morning-show'
  | 'week-one'
  | 'days-25'
  | 'days-50'
  | 'days-100'
  | 'days-175'
  | 'days-365';

export interface BoxOfficeAvatarMeta {
  id: BoxOfficeAvatarId;
  tier: number;
  name: string;
  milestoneLabel: string;
  unlockStreak: number;
  color: string;
  glowColor: string;
}

export interface MeterSegment {
  tier: Exclude<TierId, 'assam'>;
  amount: number;
}

export interface PartySettings {
  startingLives: number;
  maxLives: number;
  meterTarget: number;
  fuseMinMs: number;
  fuseMaxMs: number;
  minTurnMs: number;
  maxPlayers: number;
  isPrivate: boolean;
  propTheme: ArenaPropTheme;
  fillWithBots: boolean;
}

export interface PartyPlayer {
  id: string;
  name: string;
  avatarId: BoxOfficeAvatarId;
  seatIndex: number;
  lives: number;
  isBot: boolean;
  connected: boolean;
  isHost: boolean;
  meterTotal: number;
  meterSegs: MeterSegment[];
  liveTyping: string;
  lastCallout?: {
    id: number;
    text: string;
    tier?: TierId;
    kind: 'pass' | 'error' | 'gain-life' | 'pop';
  };
  stats: {
    passes: number;
    rarePasses: number;
    popsTaken: number;
  };
}

export type PartyRoomPhase =
  | 'waiting'
  | 'countdown'
  | 'playing'
  | 'pop_freeze'
  | 'prompt_swap'
  | 'ended';

export interface PartyPromptSnapshot {
  id: string;
  category: string;
  shortLabel: string;
  prompt: string;
  poolSize: number;
}

export interface PartyPassEvent {
  seq: number;
  fromPlayerId: string;
  toPlayerId: string;
  movieTitle: string;
  year?: number;
  tier: Exclude<TierId, 'assam'>;
  meterGain: number;
  gainedLife: boolean;
  spinDir: 1 | -1;
}

export interface PartyPopEvent {
  seq: number;
  victimId: string;
  eliminated: boolean;
  propTheme: ArenaPropTheme;
  remainingLives: number;
  sampleAnswers: string[];
}

export interface PartyRoomState {
  code: string;
  phase: PartyRoomPhase;
  settings: PartySettings;
  players: PartyPlayer[];
  prompt: PartyPromptSnapshot | null;
  usedAnswers: string[];
  holderId: string | null;
  holderSinceMs: number | null;
  phaseEndsAtMs: number | null;
  countdownEndsAtMs: number | null;
  escalationLevel: 0 | 1 | 2 | 3 | 4 | 5;
  passCountInPrompt: number;
  promptPassCap: number;
  promptSwapReason?: 'rally' | 'meltdown' | null;
  roundNumber: number;
  winnerId: string | null;
  lastPass: PartyPassEvent | null;
  lastPop: PartyPopEvent | null;
  serverNowMs: number;
}

export interface PublicRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  phase: PartyRoomPhase;
  propTheme: ArenaPropTheme;
}

export type ClientToServerMessage =
  | {
      type: 'room:create';
      playerName: string;
      avatarId: BoxOfficeAvatarId;
      settings: Partial<PartySettings>;
    }
  | {
      type: 'room:join';
      code: string;
      playerName: string;
      avatarId: BoxOfficeAvatarId;
    }
  | {
      type: 'room:quickplay';
      playerName: string;
      avatarId: BoxOfficeAvatarId;
      maxPlayers: number;
      propTheme: ArenaPropTheme;
      soloWithBots?: boolean;
    }
  | { type: 'room:leave' }
  | { type: 'room:update-settings'; settings: Partial<PartySettings> }
  | { type: 'room:add-bot' }
  | { type: 'room:remove-bot'; botId: string }
  | { type: 'game:start' }
  | { type: 'game:play-again' }
  | { type: 'game:typing'; text: string }
  | { type: 'game:submit'; text: string }
  | { type: 'rooms:list' };

export type ServerToClientMessage =
  | { type: 'session:welcome'; playerId: string }
  | { type: 'rooms:list'; rooms: PublicRoomSummary[] }
  | { type: 'room:state'; state: PartyRoomState }
  | { type: 'room:error'; message: string }
  | { type: 'game:reject'; playerId: string; reason: string; isTrap: boolean };
