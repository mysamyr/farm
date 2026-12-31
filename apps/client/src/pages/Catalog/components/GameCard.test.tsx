import { GameId } from '@game/shared/constants';
import { fireEvent, screen } from '@testing-library/react';
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';

import '../../../bootstrap.js';
import { gameRegistry } from '../../../games/registry.js';
import {
  FARM,
  SHIKAKU,
  path,
  renderAt,
  resetApp,
  signOut,
  t,
} from '../../../test/harness.js';

import GameCard from './GameCard.js';

vi.mock('@mysamyr/react', async importOriginal => ({
  ...(await importOriginal<object>()),
  ...(await import('../../../test/session.js')).sessionHooks,
}));

beforeAll(async () => {
  for (const id of Object.values(GameId)) await gameRegistry.loadConfig(id);
});
beforeEach(resetApp);
const card = () => screen.getByRole('button', { name: /Farm/ });

it('opens the game', () => {
  renderAt('/', <GameCard game={FARM} />);

  fireEvent.click(card());
  expect(path()).toBe('/farm');
});

it('locks multiplayer games for visitors', () => {
  signOut();
  renderAt('/', <GameCard game={FARM} />);

  expect(card().getAttribute('aria-disabled')).toBe('true');
  fireEvent.click(card());
  expect(path()).toBe('/');
  expect(screen.getByRole('tooltip').textContent).toBe(
    t.catalog.registrationRequired
  );
});

it('keeps single-player games open to visitors', () => {
  signOut();
  renderAt('/', <GameCard game={SHIKAKU} />);

  fireEvent.click(screen.getByRole('button', { name: /Shikaku/ }));
  expect(path()).toBe('/shikaku/play');
});
