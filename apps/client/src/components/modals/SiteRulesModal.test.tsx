import { useModalStore } from '@game/client-core/store';
import { render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';

import { resetApp, t } from '../../test/harness.js';

import SiteRulesModal from './SiteRulesModal.js';

beforeEach(() => {
  resetApp();
  useModalStore.getState().showModal({ component: () => null });
});

it('shows every section of the site rules', () => {
  render(<SiteRulesModal />);
  for (const { heading } of t.siteRules.sections) {
    expect(screen.getByRole('heading', { name: heading })).toBeTruthy();
  }
});
