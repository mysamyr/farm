import { GameId } from '@game/shared/constants';
import { act, fireEvent, screen } from '@testing-library/react';
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';

import '../../../bootstrap.js';
import { gameRegistry } from '../../../games/registry.js';
import { useFavoritesStore } from '../../../store/index.js';
import {
  FARM,
  SHIKAKU,
  path,
  renderAt,
  resetApp,
  signOut,
  snackbar,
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
beforeEach(() => {
  resetApp();
  useFavoritesStore.setState({ userId: 'user', loaded: true });
});
const card = () => screen.getByRole('heading', { name: /Farm/ }).closest('button')!;
const farmTitle = () => gameRegistry.get(GameId.farm).title('en' as never);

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

it('adds and removes a favorite without opening the game', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(() =>
    Promise.resolve(new Response(null, { status: 204 })));
  vi.stubGlobal('fetch', fetch);
  renderAt('/', <GameCard game={FARM} />);
  const star = screen.getByRole('button', { name: t.catalog.addFavorite(farmTitle()) });
  expect(star.getAttribute('aria-pressed')).toBe('false');
  expect(card().querySelector('button')).toBeNull();
  await act(async () => {
    fireEvent.click(star);
    await Promise.resolve();
  });
  expect(star.getAttribute('aria-pressed')).toBe('true');
  expect(path()).toBe('/');
  expect(fetch).toHaveBeenLastCalledWith('/api/profile/favorites/farm', { method: 'PUT' });
  await act(async () => {
    fireEvent.click(star);
    await Promise.resolve();
  });
  expect(star.getAttribute('aria-pressed')).toBe('false');
  expect(fetch).toHaveBeenLastCalledWith('/api/profile/favorites/farm', { method: 'DELETE' });
});

it('hides the star for visitors and disables it until favorites load', () => {
  useFavoritesStore.setState({ loaded: false });
  const { unmount } = renderAt('/', <GameCard game={FARM} />);
  expect(screen.getByRole<HTMLButtonElement>('button', { name: t.catalog.addFavorite(farmTitle()) }).disabled).toBe(true);
  unmount();
  signOut();
  renderAt('/', <GameCard game={FARM} />);
  expect(screen.queryByRole('button', { name: t.catalog.addFavorite(farmTitle()) })).toBeNull();
});

it('retains the star state after save failures and shows an error', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  useFavoritesStore.setState({ gameIds: [GameId.farm] });
  renderAt('/', <GameCard game={FARM} />);
  const star = screen.getByRole('button', { name: t.catalog.removeFavorite(farmTitle()) });
  await act(async () => {
    fireEvent.click(star);
    await Promise.resolve();
  });
  expect(star.getAttribute('aria-pressed')).toBe('true');
  expect(snackbar()).toBe(t.catalog.favoritesSaveFailed);
});

it('exposes a tooltip and a keyboard-focusable toggle', () => {
  renderAt('/', <GameCard game={FARM} />);
  const star = screen.getByRole('button', { name: t.catalog.addFavorite(farmTitle()) });
  star.focus();
  expect(document.activeElement).toBe(star);
  expect(star.getAttribute('type')).toBe('button');
  fireEvent.mouseEnter(star.parentElement!);
  expect(screen.getByRole('tooltip').textContent).toBe(t.catalog.addFavorite(farmTitle()));
});
