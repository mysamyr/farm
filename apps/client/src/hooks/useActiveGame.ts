import { useCallback, useMemo } from 'react';

import { useRoom } from '@game/client-core/hooks';
import { emitEvent } from '@game/client-core/socket';
import { EVENTS, GameId, ROOM_STATES } from '@game/shared/constants';
import { isMultiplayerGame } from '@game/shared/utils';
import { useLocation, useNavigate } from 'react-router-dom';

import { getGameIdFromPathname, getGameEntryPath } from '../constants/index.js';
import { useGamesStore } from '../store/index.js';

export function useActiveGame(): {
  activeGame: GameId | null;
  cleanupCurrentIdleRoom: () => void;
  setActiveGame: (gameId: GameId) => void;
} {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentRoom, clearCurrentRoom } = useRoom();
  const { games } = useGamesStore();

  const gameIdSet = useMemo(() => new Set(games.map(g => g.id)), [games]);

  const isValidGameId = useCallback(
    (value: string | undefined): value is GameId => {
      return !!value && gameIdSet.has(value as GameId);
    },
    [gameIdSet]
  );

  const gameParam = getGameIdFromPathname(location.pathname);
  const activeGame = isValidGameId(gameParam) ? gameParam : null;

  const cleanupCurrentIdleRoom = useCallback((): void => {
    if (!currentRoom || currentRoom.state !== ROOM_STATES.IDLE) {
      return;
    }

    emitEvent(EVENTS.ROOM_LEAVE, { roomId: currentRoom.id }, res => {
      if (res.ok) {
        clearCurrentRoom();
      }
    });
  }, [clearCurrentRoom, currentRoom]);

  const setActiveGame = useCallback(
    (gameId: GameId): void => {
      const game = games.find(candidate => candidate.id === gameId);
      if (!game) {
        throw new Error(`Unknown game: "${gameId}"`);
      }
      if (gameId !== activeGame && isMultiplayerGame(game)) {
        cleanupCurrentIdleRoom();
      }

      void navigate(getGameEntryPath(game));
    },
    [activeGame, cleanupCurrentIdleRoom, games, navigate]
  );

  return {
    activeGame,
    cleanupCurrentIdleRoom,
    setActiveGame,
  };
}
