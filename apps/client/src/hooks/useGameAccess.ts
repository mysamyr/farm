import { useIdentity } from '@game/client-core/hooks';
import type { GameMetadata } from '@game/shared/types';
import { isMultiplayerGame } from '@game/shared/utils';
import { useUser } from '@mysamyr/react';

export type GameAccess = 'allowed' | 'pending' | 'locked';

/** Multiplayer games need a signed-in user; everything else is open. */
export function useGameAccess(game: GameMetadata | undefined): GameAccess {
  const { user, isLoaded } = useUser();
  const { identity } = useIdentity();

  if (!isMultiplayerGame(game) || identity) return 'allowed';
  if (!isLoaded || user) return 'pending';
  return 'locked';
}
