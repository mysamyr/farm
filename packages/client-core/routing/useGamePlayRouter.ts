import { useCallback } from 'react';

import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { getGamePlayPath, getGamePlayRoute } from './play.js';

export type GamePlayNavigateOptions = {
  replace?: boolean;
  search?: URLSearchParams;
  state?: unknown;
};

export function useGamePlayRouter({
  indexTrailingSlash = false,
}: { indexTrailingSlash?: boolean } = {}) {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const { gameId } = useParams<{ gameId: string }>();

  if (!gameId) {
    throw new Error('useGamePlayRouter must be used inside a game play route');
  }

  const route = getGamePlayRoute(pathname, gameId);
  const getPath = useCallback(
    (nextRoute = '', params?: URLSearchParams) => {
      const path = getGamePlayPath(gameId, nextRoute);
      const query = params?.toString();
      return `${path}${!nextRoute && indexTrailingSlash ? '/' : ''}${query ? `?${query}` : ''}`;
    },
    [gameId, indexTrailingSlash]
  );

  const navigateTo = useCallback(
    (
      nextRoute: string,
      { search, ...options }: GamePlayNavigateOptions = {}
    ) => {
      void navigate(getPath(nextRoute, search), options);
    },
    [getPath, navigate]
  );

  const replace = useCallback(
    (nextRoute: string, options?: Omit<GamePlayNavigateOptions, 'replace'>) => {
      navigateTo(nextRoute, { ...options, replace: true });
    },
    [navigateTo]
  );

  const exitToHub = useCallback(() => {
    void navigate('/');
  }, [navigate]);

  return {
    gameId,
    pathname,
    route,
    search,
    basePath: getPath(),
    getPath,
    navigate: navigateTo,
    replace,
    exitToHub,
  };
}
