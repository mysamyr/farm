import { GameId } from '@game/shared/constants';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { useFavoritesStore } from '../store/index.js';
import { resetApp, signOut, snackbar, t } from '../test/harness.js';
import { session } from '../test/session.js';

import { useFavoriteGames, useFavoritesLoader } from './useFavoriteGames.js';

vi.mock('@mysamyr/react', async importOriginal => ({
  ...(await importOriginal<object>()),
  ...(await import('../test/session.js')).sessionHooks,
}));

const fetch = vi.fn<typeof globalThis.fetch>();
const advance = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));
const favorites = () => useFavoritesStore.getState();

function useFavorites() {
  useFavoritesLoader();
  return useFavoriteGames();
}

beforeEach(() => {
  vi.useFakeTimers();
  resetApp();
  fetch.mockReset().mockResolvedValue(Response.json({ gameIds: [] }));
  vi.stubGlobal('fetch', fetch);
});

it('does not fetch for guests', async () => {
  signOut();
  const { result } = renderHook(useFavorites);
  await advance();
  expect(fetch).not.toHaveBeenCalled();
  expect(result.current.isSignedIn).toBe(false);
});

it('loads persisted favorites and clears them after sign-out', async () => {
  fetch.mockResolvedValue(Response.json({ gameIds: [GameId.shikaku] }));
  const { result, rerender } = renderHook(useFavorites);
  await advance();
  expect(result.current.favoriteIds).toEqual([GameId.shikaku]);
  signOut();
  rerender();
  expect(result.current.favoriteIds).toEqual([]);
  expect(favorites().gameIds).toEqual([]);
});

it('saves additions and removals and prevents duplicate in-flight requests', async () => {
  const { result } = renderHook(useFavorites);
  await advance();
  let resolveSave!: (value: Response) => void;
  fetch.mockImplementationOnce(() => new Promise(resolve => { resolveSave = resolve; }));
  let saved!: Promise<boolean>;
  act(() => { saved = result.current.toggleFavorite(GameId.shikaku); });
  expect(result.current.pendingIds).toEqual([GameId.shikaku]);
  await act(async () => { expect(await result.current.toggleFavorite(GameId.shikaku)).toBe(false); });
  expect(fetch).toHaveBeenCalledTimes(2);
  await act(async () => {
    resolveSave(new Response(null, { status: 204 }));
    expect(await saved).toBe(true);
  });
  expect(result.current.favoriteIds).toEqual([GameId.shikaku]);
  fetch.mockResolvedValueOnce(new Response(null, { status: 204 }));
  await act(async () => { await result.current.toggleFavorite(GameId.shikaku); });
  expect(result.current.favoriteIds).toEqual([]);
  expect(result.current.pendingIds).toEqual([]);
  expect(fetch).toHaveBeenLastCalledWith('/api/profile/favorites/shikaku', { method: 'DELETE' });
});

it('leaves favorites unchanged after a failed save and allows retry', async () => {
  const { result } = renderHook(useFavorites);
  await advance();
  fetch.mockRejectedValueOnce(new Error('offline'));
  await act(async () => { expect(await result.current.toggleFavorite(GameId.farm)).toBe(false); });
  expect(result.current.favoriteIds).toEqual([]);
  expect(result.current.pendingIds).toEqual([]);
  expect(snackbar()).toBe(t.catalog.favoritesSaveFailed);
  await act(async () => { await result.current.toggleFavorite(GameId.farm); });
  expect(result.current.favoriteIds).toEqual([GameId.farm]);
});

it('retries failed loads and cancels retry on unmount', async () => {
  fetch.mockRejectedValueOnce(new Error('offline'));
  const { result, unmount } = renderHook(useFavorites);
  await advance();
  expect(result.current.isLoaded).toBe(false);
  expect(snackbar()).toBe(t.catalog.favoritesLoadFailed);
  await advance(5000);
  expect(result.current.isLoaded).toBe(true);
  unmount();
  await advance(5000);
  expect(fetch).toHaveBeenCalledTimes(2);
});

it('ignores a stale load after switching accounts', async () => {
  let resolveLoad!: (value: Response) => void;
  fetch.mockImplementationOnce(() => new Promise(resolve => { resolveLoad = resolve; }));
  const { result, rerender } = renderHook(useFavorites);
  session.user = { id: 'other' };
  rerender();
  await advance();
  await act(async () => {
    resolveLoad(Response.json({ gameIds: [GameId.farm] }));
    await Promise.resolve();
  });
  expect(result.current.favoriteIds).toEqual([]);
  expect(favorites().userId).toBe('other');
});

it('ignores stale saves even after signing back into the same account', async () => {
  const { result, rerender } = renderHook(useFavorites);
  await advance();
  let resolveSave!: (value: Response) => void;
  fetch.mockImplementationOnce(() => new Promise(resolve => { resolveSave = resolve; }));
  let saved!: Promise<boolean>;
  act(() => { saved = result.current.toggleFavorite(GameId.farm); });
  signOut();
  rerender();
  session.user = { id: 'user' };
  rerender();
  await advance();
  await act(async () => {
    resolveSave(new Response(null, { status: 204 }));
    expect(await saved).toBe(false);
  });
  expect(result.current.favoriteIds).toEqual([]);
  expect(result.current.pendingIds).toEqual([]);
});

it('preserves simultaneous saves for different games', async () => {
  const { result } = renderHook(useFavorites);
  await advance();
  await act(async () => {
    await Promise.all([
      result.current.toggleFavorite(GameId.farm),
      result.current.toggleFavorite(GameId.shikaku),
    ]);
  });
  expect(result.current.favoriteIds).toEqual([GameId.farm, GameId.shikaku]);
  expect(result.current.pendingIds).toEqual([]);
});
