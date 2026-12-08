import { useCallback } from 'react';

import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { getGamePlayPath, getGamePlayRoute } from './play.js';

export type GamePlayNavigateOptions = {
  replace?: boolean;
  state?: unknown;
};

export function useGamePlayRouter() {
  const navigate = useNavigate();
  const location = useLocation();
  const { gameId } = useParams<{ gameId: string }>();

  if (!gameId) {
    throw new Error('useGamePlayRouter must be used inside a game play route');
  }

  const route = getGamePlayRoute(location.pathname, gameId);
  const getPath = useCallback(
    (nextRoute = '') => getGamePlayPath(gameId, nextRoute),
    [gameId]
  );

  const navigateTo = useCallback(
    (nextRoute: string, options?: GamePlayNavigateOptions) => {
      void navigate(getPath(nextRoute), options);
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
    route,
    basePath: getPath(),
    getPath,
    navigate: navigateTo,
    replace,
    exitToHub,
  };
}
