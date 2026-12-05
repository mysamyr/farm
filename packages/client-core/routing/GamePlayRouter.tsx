import { type ReactElement, type ReactNode, useEffect } from 'react';

import { normalizeGamePlayRoute } from './play.js';
import { useGamePlayRouter } from './useGamePlayRouter.js';

type GamePlayRouterProps = {
  activeRoute: string;
  routes: Readonly<Record<string, ReactNode>>;
};

export function GamePlayRouter({
  activeRoute,
  routes,
}: GamePlayRouterProps): ReactElement | null {
  const canonicalRoute = normalizeGamePlayRoute(activeRoute);
  const screen = routes[canonicalRoute];
  const { route, replace } = useGamePlayRouter();

  if (screen === undefined) {
    throw new Error(`No game play screen registered for "${canonicalRoute}"`);
  }

  useEffect(() => {
    if (route !== canonicalRoute) {
      replace(canonicalRoute);
    }
  }, [canonicalRoute, replace, route]);

  return route === canonicalRoute ? <>{screen}</> : null;
}
