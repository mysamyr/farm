import { GameColor } from '@game/shared/constants';
import { expect, it } from 'vitest';

import { Theme } from '../constants/index.js';

import { applyAccentColor, applyTheme, getTheme, setTheme } from './index.js';

it('stores the theme and applies it to the page', () => {
  expect(getTheme()).toBe(Theme.LIGHT);
  setTheme(Theme.DARK);
  expect(getTheme()).toBe(Theme.DARK);

  applyTheme(Theme.DARK);
  applyAccentColor(GameColor.teal);
  expect(document.documentElement.dataset).toMatchObject({
    theme: 'dark',
    accent: 'teal',
  });
});
