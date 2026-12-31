import { LanguageCode, Theme } from '@game/shared/constants';
import { expect, it } from 'vitest';

import { LOCAL_STORAGE_KEY } from '../constants/index.js';

import { readGuestPreferences, writeGuestPreferences } from './index.js';

it('reads back the visitor preferences', () => {
  const preferences = { language: LanguageCode.UA, theme: Theme.DARK };
  writeGuestPreferences(preferences);
  expect(readGuestPreferences()).toEqual(preferences);
});

it.each(['not json', '{"language":"de","theme":"blue"}', 'null'])(
  'falls back to the defaults for %s',
  stored => {
    localStorage.setItem(LOCAL_STORAGE_KEY.GUEST_PREFERENCES, stored);
    expect(readGuestPreferences()).toEqual({
      language: LanguageCode.EN,
      theme: Theme.LIGHT,
    });
  }
);
