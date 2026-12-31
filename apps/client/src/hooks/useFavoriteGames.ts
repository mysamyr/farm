import { useEffect, useEffectEvent } from 'react';

import { useLanguage, useSnackbar } from '@game/client-core/hooks';
import type { GameId } from '@game/shared/constants';
import { useUser } from '@mysamyr/react';

import { fetchFavoriteGames, setGameFavorite } from '../api/profile.js';
import { useFavoritesStore } from '../store/index.js';

const RETRY_DELAY_MS = 5000;

export function useFavoritesLoader(): void {
  const { user } = useUser();
  const userId = user?.id ?? null;
  const { translation } = useLanguage();
  const { showSnackbar } = useSnackbar();
  const reportFailure = useEffectEvent(() => {
    showSnackbar(translation.catalog.favoritesLoadFailed);
  });

  useEffect(() => {
    const generation = useFavoritesStore.getState().startSession(userId);
    const controller = new AbortController();
    let retryTimer: number | undefined;
    let reportedFailure = false;

    const load = async (): Promise<void> => {
      try {
        const { gameIds } = await fetchFavoriteGames(controller.signal);
        if (controller.signal.aborted) return;
        useFavoritesStore.setState({ gameIds, loaded: true });
      } catch {
        if (controller.signal.aborted) return;
        if (!reportedFailure) {
          reportFailure();
          reportedFailure = true;
        }
        retryTimer = window.setTimeout(() => void load(), RETRY_DELAY_MS);
      }
    };

    if (userId) void load();

    return () => {
      controller.abort();
      window.clearTimeout(retryTimer);
      if (useFavoritesStore.getState().generation === generation) {
        useFavoritesStore.getState().startSession(null);
      }
    };
  }, [userId]);
}

export function useFavoriteGames() {
  const { user } = useUser();
  const userId = user?.id ?? null;
  const state = useFavoritesStore();
  const { translation } = useLanguage();
  const { showSnackbar } = useSnackbar();
  const isLoaded = Boolean(userId && state.userId === userId && state.loaded);

  async function toggleFavorite(gameId: GameId): Promise<boolean> {
    const current = useFavoritesStore.getState();
    if (
      !userId ||
      current.userId !== userId ||
      !current.loaded ||
      current.pendingIds.includes(gameId)
    ) {
      return false;
    }
    const { generation } = current;
    const favorite = !current.gameIds.includes(gameId);
    useFavoritesStore.setState({ pendingIds: [...current.pendingIds, gameId] });
    try {
      await setGameFavorite(gameId, favorite);
      if (useFavoritesStore.getState().generation !== generation) return false;
      useFavoritesStore.setState(latest => ({
        gameIds: favorite
          ? [...latest.gameIds, gameId]
          : latest.gameIds.filter(id => id !== gameId),
      }));
      return true;
    } catch {
      if (useFavoritesStore.getState().generation === generation) {
        showSnackbar(translation.catalog.favoritesSaveFailed);
      }
      return false;
    } finally {
      if (useFavoritesStore.getState().generation === generation) {
        useFavoritesStore.setState(latest => ({
          pendingIds: latest.pendingIds.filter(id => id !== gameId),
        }));
      }
    }
  }

  return {
    favoriteIds: isLoaded ? state.gameIds : [],
    pendingIds: isLoaded ? state.pendingIds : [],
    isSignedIn: Boolean(userId),
    isLoaded,
    toggleFavorite,
  };
}
