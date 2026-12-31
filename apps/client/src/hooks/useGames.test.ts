import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useGamesStore } from '../store/index.js';
import { FARM, resetApp } from '../test/harness.js';

import { useGamesLoader } from './index.js';

beforeEach(resetApp);

describe('useGamesLoader', () => {
  beforeEach(() => useGamesStore.setState({ games: [], loading: true }));

  it('loads the catalog once', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(Response.json([FARM]));
    vi.stubGlobal('fetch', fetch);

    renderHook(() => useGamesLoader());

    await waitFor(() =>
      expect(useGamesStore.getState()).toMatchObject({
        games: [FARM],
        loading: false,
      })
    );
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('stores the error', async () => {
    vi.stubGlobal('fetch', () =>
      Promise.resolve(new Response(null, { status: 503 }))
    );

    renderHook(() => useGamesLoader());

    await waitFor(() =>
      expect(useGamesStore.getState().error).toContain('503')
    );
  });
});
