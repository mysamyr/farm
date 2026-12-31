import { GameId } from '@game/shared/constants';
import { fireEvent, screen } from '@testing-library/react';
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';

import '../../bootstrap.js';
import { gameRegistry } from '../../games/registry.js';
import { useGamesStore } from '../../store/index.js';
import { path, renderAt, resetApp, t } from '../../test/harness.js';

import CatalogPage from './index.js';

vi.mock('@mysamyr/react', async importOriginal => ({
  ...(await importOriginal<object>()),
  ...(await import('../../test/session.js')).sessionHooks,
}));

beforeAll(async () => {
  for (const id of Object.values(GameId)) await gameRegistry.loadConfig(id);
});
beforeEach(resetApp);
const card = (id: GameId) => {
  const title = gameRegistry.get(id).title('en' as never);
  return screen
    .getByRole('heading', { name: new RegExp(title) })
    .closest('button')!;
};

it('opens a game', () => {
  renderAt('/', <CatalogPage />);

  fireEvent.click(card(GameId.farm));
  expect(path()).toBe('/farm');
  fireEvent.click(card(GameId.shikaku));
  expect(path()).toBe('/shikaku/play');
});

it('can be empty', () => {
  useGamesStore.setState({ games: [] });
  renderAt('/', <CatalogPage />);
  expect(screen.getByText(t.catalog.empty)).toBeTruthy();
});
