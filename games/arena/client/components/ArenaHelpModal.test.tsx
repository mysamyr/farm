import { LanguageCode } from '@game/client-core/constants';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { EffectId } from '../../shared/index.js';
import { getArenaTranslations } from '../i18n/index.js';

import ArenaHelpModal from './ArenaHelpModal.js';

const { help } = getArenaTranslations(LanguageCode.EN);

it('explains the game', () => {
  render(<ArenaHelpModal />);

  expect(screen.getByText(help.goal)).toBeTruthy();
  expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(
    Object.values(EffectId).length + help.turnSteps.length
  );
});
