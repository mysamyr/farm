import { ERROR, GameId } from '@game/shared/constants';
import { describe, expect, it, vi } from 'vitest';

import {
  fetchFavoriteGames,
  fetchProfile,
  saveUsername,
  setGameFavorite,
} from './profile.js';

describe('profile requests', () => {
  const profile = { id: 'user', username: 'Anna' };
  const respond = (status: number, body: unknown) => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(Response.json(body, { status }));
    vi.stubGlobal('fetch', fetch);
    return fetch;
  };

  it('loads the profile', async () => {
    const { signal } = new AbortController();
    respond(200, profile);
    await expect(fetchProfile(signal)).resolves.toEqual(profile);
    respond(401, {});
    await expect(fetchProfile(signal)).rejects.toThrow('401');
  });

  it('loads favorites with an abort signal and reports load failures', async () => {
    const { signal } = new AbortController();
    const fetch = respond(200, { gameIds: [GameId.shikaku] });
    await expect(fetchFavoriteGames(signal)).resolves.toEqual({
      gameIds: [GameId.shikaku],
    });
    expect(fetch).toHaveBeenCalledWith('/api/profile/favorites', { signal });
    respond(401, {});
    await expect(fetchFavoriteGames(signal)).rejects.toThrow('401');
  });

  it('adds and removes favorites without trying to parse empty responses', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetch);
    await setGameFavorite(GameId.shikaku, true);
    expect(fetch).toHaveBeenLastCalledWith('/api/profile/favorites/shikaku', {
      method: 'PUT',
    });
    await setGameFavorite(GameId.shikaku, false);
    expect(fetch).toHaveBeenLastCalledWith('/api/profile/favorites/shikaku', {
      method: 'DELETE',
    });
    respond(500, {});
    await expect(setGameFavorite(GameId.shikaku, true)).rejects.toThrow('500');
  });

  it('saves a username', async () => {
    const fetch = respond(200, profile);

    await expect(saveUsername('Anna')).resolves.toEqual({ ok: true, profile });
    expect(fetch).toHaveBeenCalledWith(
      '/api/profile/username',
      expect.objectContaining({ method: 'PUT', body: '{"username":"Anna"}' })
    );
  });

  it('returns known rejections and throws the rest', async () => {
    const error = Object.values(ERROR)[0]!;
    respond(409, { error });
    await expect(saveUsername('Anna')).resolves.toEqual({ ok: false, error });
    respond(400, { error: 'surprise' });
    await expect(saveUsername('Anna')).rejects.toThrow('400');
    respond(500, { error });
    await expect(saveUsername('Anna')).rejects.toThrow('500');
  });
});
