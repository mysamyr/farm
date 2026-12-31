import { LanguageCode } from '@game/client-core/constants';
import { expect, it } from 'vitest';

import { getShikakuTranslations } from './i18n/index.js';

import { shikakuConfig } from './index.js';

it.each([LanguageCode.EN, LanguageCode.UA])(
  'uses game translations for catalog metadata in %s',
  language => {
    const { game } = getShikakuTranslations(language);

    expect(shikakuConfig.title(language)).toBe(game.name);
    expect(shikakuConfig.shortDescription(language)).toBe(
      game.shortDescription
    );
    expect(game.name).toBeTruthy();
    expect(game.shortDescription).toBeTruthy();
  }
);
