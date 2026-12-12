import {
  getGamePlayPath,
  isGamePlayPathname,
  isGamePlayPathnameForGame,
} from '@game/client-core/routing';
import type { GameMetadata } from '@game/shared/types';
import { isSinglePlayerGame } from '@game/shared/utils';

export const LOCAL_STORAGE_KEY = {
  THEME: 'farm:theme',
  STATISTICS: 'farm:statistics',
} as const;

export const PATHS = {
  CATALOG: '/',
  GAME: '/:gameId',
  GAME_BOARD: '/:gameId/play/*',
} as const;

export function getCatalogPath(): string {
  return PATHS.CATALOG;
}

export function getGamePath(gameId: string): string {
  return `/${gameId}`;
}

export function getGameBoardPath(gameId: string): string {
  return getGamePlayPath(gameId);
}

export function getGameEntryPath(game: GameMetadata): string {
  return isSinglePlayerGame(game)
    ? getGameBoardPath(game.id)
    : getGamePath(game.id);
}

export function getGameIdFromPathname(pathname: string): string | undefined {
  const [gameId] = pathname.split('/').filter(Boolean);
  return gameId;
}

export function isCatalogPathname(pathname: string): boolean {
  return pathname === PATHS.CATALOG;
}

export function isGameBoardPathname(pathname: string): boolean {
  return isGamePlayPathname(pathname);
}

export function isGameBoardPathnameForGame(
  pathname: string,
  gameId: string
): boolean {
  return isGamePlayPathnameForGame(pathname, gameId);
}

export * from './theme.js';
