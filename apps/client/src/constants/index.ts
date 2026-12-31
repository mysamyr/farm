import {
  getGamePlayPath,
  isGamePlayPathname,
  isGamePlayPathnameForGame,
} from '@game/client-core/routing';
import type { GameMetadata } from '@game/shared/types';
import { isSinglePlayerGame } from '@game/shared/utils';
import { DEFAULT_PAGES } from '@mysamyr/react';

export const APP_TITLE = 'Game Hub';

export const LOCAL_STORAGE_KEY = {
  GUEST_PREFERENCES: 'farm:preferences',
  LEGACY_USERNAME: 'farm:username',
  LEGACY_USER_ID: 'farm:userId',
} as const;

export const PATHS = {
  CATALOG: '/',
  GAME: '/:gameId',
  GAME_BOARD: '/:gameId/play/*',
  SIGN_IN: DEFAULT_PAGES.signIn,
  SIGN_UP: DEFAULT_PAGES.signUp,
  VERIFY_EMAIL: DEFAULT_PAGES.verifyEmail,
  FORGOT_PASSWORD: DEFAULT_PAGES.forgotPassword,
  RESET_PASSWORD: DEFAULT_PAGES.resetPassword,
  CONFIRM_EMAIL_CHANGE: DEFAULT_PAGES.confirmEmailChange,
  PROFILE: DEFAULT_PAGES.profile,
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

export { Theme } from '@game/shared/constants';
