import { type ReactElement } from 'react';

import { useTranslation } from '@mysamyr/ui';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { PATHS } from '../../constants/index.js';
import { useActiveGame, useGameAccess, useGames } from '../../hooks/index.js';

/** Layout route that keeps signed-out visitors out of multiplayer games. */
export function RequireAuth(): ReactElement {
  const location = useLocation();
  const { t } = useTranslation();
  const { activeGame } = useActiveGame();
  const { getGame } = useGames();
  const access = useGameAccess(activeGame ? getGame(activeGame) : undefined);

  if (access === 'pending') {
    return <p>{t.loading}</p>;
  }
  if (access === 'locked') {
    return (
      <Navigate
        to={PATHS.SIGN_IN}
        replace
        state={{ from: location.pathname }}
      />
    );
  }
  return <Outlet />;
}
