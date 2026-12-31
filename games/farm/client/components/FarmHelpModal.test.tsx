import { LanguageCode } from '@game/client-core/constants';
import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';

import { getFarmTranslations } from '../i18n/index.js';

import FarmHelpModal from './FarmHelpModal.js';

const { help } = getFarmTranslations(LanguageCode.EN);

it('explains the rules', () => {
  render(<FarmHelpModal />);

  expect(screen.getByText(help.goal)).toBeTruthy();
  expect(
    within(screen.getByRole('list')).getAllByRole('listitem')
  ).toHaveLength(help.rules.length);
});
