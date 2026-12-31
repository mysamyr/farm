import { LanguageCode } from '@game/client-core/constants';
import { useLanguageStore } from '@game/client-core/store';
import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';

import { getShikakuTranslations } from '../i18n/index.js';
import { shikakuConfig } from '../index.js';

import ShikakuHelpModal from './ShikakuHelpModal.js';

it.each([LanguageCode.EN, LanguageCode.UA])(
  'explains the game in %s',
  language => {
    useLanguageStore.getState().setLanguage(language);
    const { help } = getShikakuTranslations(language);

    render(<ShikakuHelpModal />);

    expect(screen.getByText(help.goal)).toBeTruthy();
    expect(
      within(screen.getByRole('list')).getAllByRole('listitem')
    ).toHaveLength(help.rules.length);
  }
);

it('registers the help modal in the game configuration', () => {
  expect(shikakuConfig.HelpModal).toBe(ShikakuHelpModal);
});
