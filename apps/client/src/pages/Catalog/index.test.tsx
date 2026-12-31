import { GameId } from '@game/shared/constants';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';

import '../../bootstrap.js';
import { gameRegistry } from '../../games/registry.js';
import { useFavoritesStore, useGamesStore } from '../../store/index.js';
import { path, renderAt, resetApp, signOut, t } from '../../test/harness.js';

import CatalogPage from './index.js';

vi.mock('@mysamyr/react', async importOriginal => ({
  ...(await importOriginal<object>()),
  ...(await import('../../test/session.js')).sessionHooks,
}));

beforeAll(async () => {
  for (const id of Object.values(GameId)) await gameRegistry.loadConfig(id);
});
beforeEach(resetApp);
const farmTitle = () => gameRegistry.get(GameId.farm).title('en' as never);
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

it('hides the Favorites category when empty or signed out', () => {
  const { unmount } = renderAt('/', <CatalogPage />);
  expect(screen.queryByRole('region', { name: t.catalog.favoritesSection })).toBeNull();
  unmount();
  useFavoritesStore.setState({ userId: 'user', loaded: true, gameIds: [GameId.farm] });
  signOut();
  renderAt('/', <CatalogPage />);
  expect(screen.queryByRole('region', { name: t.catalog.favoritesSection })).toBeNull();
});

it('moves favorites out of their normal categories', () => {
  useFavoritesStore.setState({ userId: 'user', loaded: true, gameIds: [GameId.shikaku, GameId.farm] });
  renderAt('/', <CatalogPage />);
  expect(screen.getAllByRole('heading', { level: 2 }).map(heading => heading.textContent)).toEqual([
    t.catalog.favoritesSection, t.catalog.multiplayerSection,
  ]);
  const section = screen.getByRole('region', { name: t.catalog.favoritesSection });
  expect(within(section).getAllByRole('heading', { level: 3 }).map(heading => heading.textContent)).toEqual([farmTitle(), 'Shikaku']);
  expect(within(screen.getByRole('region', { name: t.catalog.multiplayerSection })).queryByRole('heading', { name: farmTitle() })).toBeNull();
  expect(screen.getAllByRole('heading', { name: farmTitle() })).toHaveLength(1);
});

it('hides unavailable favorites and reveals saved favorites once games return', () => {
  useFavoritesStore.setState({ userId: 'user', loaded: true, gameIds: [GameId.shikaku] });
  const games = useGamesStore.getState().games;
  useGamesStore.setState({ games: games.filter(game => game.id !== GameId.shikaku) });
  renderAt('/', <CatalogPage />);
  expect(screen.queryByRole('region', { name: t.catalog.favoritesSection })).toBeNull();
  act(() => useGamesStore.setState({ games }));
  expect(screen.getByRole('region', { name: t.catalog.favoritesSection })).toBeTruthy();
});

it('keeps focus on the star while a game moves between categories', async () => {
  useFavoritesStore.setState({ userId: 'user', loaded: true });
  vi.stubGlobal('fetch', vi.fn<typeof globalThis.fetch>(() => Promise.resolve(new Response(null, { status: 204 }))));
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => { callback(0); return 0; });
  renderAt('/', <CatalogPage />);
  const region = (name: string) => screen.getByRole('region', { name });
  const toggle = async (star: HTMLElement) => {
    star.focus();
    await act(async () => {
      fireEvent.click(star);
      await Promise.resolve();
    });
  };

  await toggle(within(region(t.catalog.multiplayerSection)).getByRole('button', { name: t.catalog.addFavorite(farmTitle()) }));
  const favoriteStar = within(region(t.catalog.favoritesSection)).getByRole('button', { name: t.catalog.removeFavorite(farmTitle()) });
  expect(screen.getAllByRole('heading', { name: farmTitle() })).toHaveLength(1);
  expect(document.activeElement).toBe(favoriteStar);

  await toggle(favoriteStar);
  expect(screen.queryByRole('region', { name: t.catalog.favoritesSection })).toBeNull();
  expect(document.activeElement).toBe(
    within(region(t.catalog.multiplayerSection)).getByRole('button', { name: t.catalog.addFavorite(farmTitle()) })
  );
  expect(path()).toBe('/');
});
