import { ERROR } from '@game/shared/constants';
import { describe, expect, it, vi } from 'vitest';

import { LOCAL_STORAGE_KEY } from '../constants/index.js';

import {
  clearLegacyIdentity,
  fetchProfile,
  readLegacyUsername,
  saveUsername,
} from './index.js';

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

  it('reads and forgets the name chosen before accounts', () => {
    expect(readLegacyUsername()).toBe('');
    localStorage.setItem(LOCAL_STORAGE_KEY.LEGACY_USERNAME, 'Old');
    localStorage.setItem(LOCAL_STORAGE_KEY.LEGACY_USER_ID, 'id');

    expect(readLegacyUsername()).toBe('Old');
    clearLegacyIdentity();
    expect(localStorage).toHaveLength(0);
  });
});
