import { GameColor } from '@game/shared/constants';
import { expect, it } from 'vitest';

import { Theme } from '../constants/index.js';

import { applyAccentColor, applyTheme } from './index.js';

it('applies the theme and accent to the page', () => {
  applyTheme(Theme.DARK);
  applyAccentColor(GameColor.teal);
  expect(document.documentElement.dataset).toMatchObject({
    theme: 'dark',
    accent: 'teal',
  });
});
