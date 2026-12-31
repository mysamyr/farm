import { useEffect } from 'react';

import { fetchGames } from '../api/games.js';
import { useGamesStore } from '../store/index.js';

/**
 * Fetches available games from the server and populates the games store.
 * Should be called once at app initialization.
 */
export function useGamesLoader(): void {
  const { setGames, setError, loading, games } = useGamesStore();

  useEffect(() => {
    // Skip if already loaded
    if (!loading && games.length > 0) {
      return;
    }

    const controller = new AbortController();

    fetchGames(controller.signal).then(setGames, (err: unknown) => {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load games');
    });

    return () => {
      controller.abort();
    };
  }, [loading, games.length, setGames, setError]);
}

/**
 * Returns the games state from the store.
 */
export function useGames() {
  const { games, loading, error, getGame, getDefaultGameId } = useGamesStore();
  return { games, loading, error, getGame, getDefaultGameId };
}
