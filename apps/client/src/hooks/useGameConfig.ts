import { useEffect, useState } from 'react';

import type { GameConfig } from '@game/client-core/types';
import type { GameId } from '@game/shared/constants';

import { gameRegistry } from '../games/registry.js';

import { useGames } from './useGames.js';

/**
 * Hook to load a game plugin configuration.
 * Returns the config once loaded, undefined while loading.
 */
export function useGameConfig(gameId: GameId | null): {
  config: GameConfig | undefined;
  loading: boolean;
  error: Error | null;
} {
  const { getGame } = useGames();
  const [config, setConfig] = useState<GameConfig | undefined>(() =>
    gameId ? gameRegistry.getConfig(gameId) : undefined
  );
  const [loading, setLoading] = useState(!!gameId && !config);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!gameId) {
      setConfig(undefined);
      setLoading(false);
      setError(null);
      return;
    }

    // If already loaded, return early
    if (gameRegistry.isLoaded(gameId)) {
      setConfig(gameRegistry.getConfig(gameId));
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    gameRegistry
      .loadConfig(gameId)
      .then(loadedConfig => {
        if (!cancelled) {
          setConfig(loadedConfig);
          setLoading(false);
        }
      })
      .catch(err => {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error(String(err)));
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [gameId]);

  const currentConfig = config?.id === gameId ? config : undefined;
  const metadata = gameId ? getGame(gameId) : undefined;
  const mismatch =
    currentConfig && metadata && currentConfig.mode !== metadata.mode;
  return {
    config: mismatch ? undefined : currentConfig,
    loading,
    error: mismatch
      ? new Error(`Game "${gameId}" config mode does not match the catalog`)
      : error,
  };
}
