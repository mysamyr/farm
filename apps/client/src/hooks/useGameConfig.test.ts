import { GameId } from '@game/shared/constants';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { gameRegistry } from '../games/registry.js';
import { resetApp } from '../test/harness.js';

import { useGameConfig } from './index.js';

beforeEach(resetApp);

describe('useGameConfig', () => {
  it('loads a config and reports a failure', async () => {
    gameRegistry.registerLoader(GameId.farm, () =>
      Promise.resolve({ id: GameId.farm, mode: 'multiplayer' } as never)
    );
    const { result, rerender } = renderHook(
      ({ id }: { id: GameId | null }) => useGameConfig(id),
      { initialProps: { id: GameId.farm as GameId | null } }
    );
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.config?.id).toBe(GameId.farm));

    rerender({ id: GameId.arena });
    expect(result.current.config).toBeUndefined();
    await waitFor(() =>
      expect(result.current.error?.message).toContain('No loader')
    );
    rerender({ id: null });
    expect(result.current).toEqual({
      config: undefined,
      loading: false,
      error: null,
    });
  });

  it('refuses a config whose mode differs from the catalog', async () => {
    gameRegistry.registerLoader(GameId.shikaku, () =>
      Promise.resolve({ id: GameId.shikaku, mode: 'multiplayer' } as never)
    );
    const { result } = renderHook(() => useGameConfig(GameId.shikaku));

    await waitFor(() =>
      expect(result.current.error?.message).toContain('mode does not match')
    );
    expect(result.current.config).toBeUndefined();
  });
});
