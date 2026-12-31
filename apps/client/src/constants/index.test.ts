import { expect, it } from 'vitest';

import { FARM, SHIKAKU } from '../test/harness.js';

import {
  getGameBoardPath,
  getGameEntryPath,
  getGameIdFromPathname,
  isCatalogPathname,
  isGameBoardPathname,
  isGameBoardPathnameForGame,
} from './index.js';

it('recognises paths', () => {
  expect(getGameEntryPath(FARM)).toBe('/farm');
  expect(getGameEntryPath(SHIKAKU)).toBe(getGameBoardPath('shikaku'));
  expect(getGameIdFromPathname('/farm/play')).toBe('farm');
  expect(getGameIdFromPathname('/')).toBeUndefined();
  expect(isCatalogPathname('/')).toBe(true);
  expect(isGameBoardPathname('/farm')).toBe(false);
  expect(isGameBoardPathnameForGame('/farm/play', 'farm')).toBe(true);
  expect(isGameBoardPathnameForGame('/farm/play', 'arena')).toBe(false);
});
