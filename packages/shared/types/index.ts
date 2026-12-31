import type {
  GameId,
  GameColor,
  LanguageCode,
  ROOM_STATES,
  Theme,
} from '../constants/index.js';

/**
 * Runtime game metadata provided by the server.
 * Used by the client to display game info without hardcoding.
 */
interface BaseGameMetadata {
  id: GameId;
  name: string;
  color: GameColor;
}

export interface MultiplayerGameMetadata extends BaseGameMetadata {
  mode: 'multiplayer';
  minPlayers: number;
  maxPlayers: number;
}

export interface SinglePlayerGameMetadata extends BaseGameMetadata {
  mode: 'single-player';
}

export type GameMetadata = MultiplayerGameMetadata | SinglePlayerGameMetadata;

/** The signed-in account; `username` is null until the user picks one. */
export interface PlayerIdentity {
  id: string;
  username: string | null;
}

export interface Profile extends PlayerIdentity, UserPreferences {}

export interface UserPreferences {
  language: LanguageCode;
  theme: Theme;
}

export interface FavoriteGames {
  gameIds: GameId[];
}

export interface MatchRecord {
  id: string;
  gameId: GameId;
  winner: boolean;
  timestamp: number;
  durationMs: number;
  players: number;
  autoWin?: boolean;
}

/** One page of the signed-in account's matches, newest first. */
export interface StatisticsPage {
  items: MatchRecord[];
  total: number;
  page: number;
  limit: number;
}

export interface BasePlayer {
  id: string;
  name: string;
}

export interface ChatMessage {
  id: string;
  /** Socket id of the author (remapped on reconnect) */
  authorId: string;
  /** Author name snapshot at send time */
  authorName: string;
  text: string;
}

export type RoomRole = 'player' | 'spectator';

export interface BaseRules {
  /**
   * checkbox, number or dropdown
   */
  [key: string]: boolean | number | string;
}

export interface VoteState {
  /** Present for mid-game rematch votes; omitted for pre-game / post-game votes. */
  expiresAt?: number;
  readyPlayerIds: string[];
}

export interface BaseRoom<
  TPlayer extends BasePlayer = BasePlayer,
  TRules extends BaseRules = BaseRules,
  TGame extends GameId = GameId,
> {
  id: string;
  name: string;
  ownerId: string;
  game: TGame;
  state: ROOM_STATES;
  players: TPlayer[];
  spectators: BasePlayer[];
  rules: TRules;
  /** Stable userIds that are not allowed to rejoin this room */
  blacklist: string[];
  /** Joining requires a password (the password itself is kept server-side only) */
  isProtected: boolean;
  winner?: string;
  /** Epoch ms when the current running match began; omitted when idle */
  startedAt?: number;
  /** Pre-game readiness, mid-game rematch, or post-game rematch vote */
  vote?: VoteState;
}

export * from './socket.js';
