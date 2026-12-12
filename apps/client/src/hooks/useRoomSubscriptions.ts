import { useEffect, useRef } from 'react';

import { LOCAL_STORAGE_KEY } from '@game/client-core/constants';
import { useLanguage, useRoom, useSnackbar } from '@game/client-core/hooks';
import {
  emitEvent,
  getSocketId,
  isSocketConnected,
  subscribe,
  unsubscribe,
} from '@game/client-core/socket';
import { resolveErrorMessage } from '@game/client-core/utils';
import {
  EVENTS,
  NOTIFICATION_TYPES,
  ROOM_STATES,
} from '@game/shared/constants';
import type {
  GameErrorPayload,
  GameStateUpdatePayload,
  RoomPayload,
  ServerNotification,
} from '@game/shared/types';
import { isSinglePlayerGame } from '@game/shared/utils';
import { useLocation, useNavigate } from 'react-router-dom';

import {
  getGameBoardPath,
  getGameIdFromPathname,
  getGamePath,
  isCatalogPathname,
  isGameBoardPathnameForGame,
  isGameBoardPathname,
} from '../constants/index.js';

import { useGamesStore } from '../store/index.js';

import { useConnection } from './useConnection.js';

export function useRoomSubscriptions(): void {
  const navigate = useNavigate();
  const location = useLocation();
  const locationRef = useRef(location);
  locationRef.current = location;
  const { setRooms, setCurrentRoom } = useRoom();
  const { showSnackbar } = useSnackbar();
  const { translation } = useLanguage();
  const { setOnline, setRejoinSettled } = useConnection();
  const previousRoomStateRef = useRef<ROOM_STATES | null>(null);

  useEffect(() => {
    let active = true;
    const cleanups: Array<() => void> = [];
    const listen: typeof subscribe = (event, handler) => {
      subscribe(event, handler);
      cleanups.push(() => unsubscribe(event, handler));
    };
    let pendingNavigation: {
      to: string;
      options?: { replace?: boolean };
      pathname: string;
    } | null = null;
    const navigateIfNeeded = (
      to: string,
      options?: { replace?: boolean }
    ): void => {
      const { games, loading } = useGamesStore.getState();
      if (loading) {
        pendingNavigation = {
          to,
          options,
          pathname: locationRef.current.pathname,
        };
        return;
      }
      const selectedGameId = getGameIdFromPathname(
        locationRef.current.pathname
      );
      if (
        games.some(
          game => game.id === selectedGameId && isSinglePlayerGame(game)
        )
      ) {
        return;
      }
      if (locationRef.current.pathname === to) {
        return;
      }
      void navigate(to, options);
    };
    const unsubscribeCatalog = useGamesStore.subscribe(state => {
      if (state.loading || !pendingNavigation) return;
      const pending = pendingNavigation;
      pendingNavigation = null;
      if (locationRef.current.pathname === pending.pathname) {
        navigateIfNeeded(pending.to, pending.options);
      }
    });

    const navigateToLobbyIfNeeded = (
      nextState: ROOM_STATES,
      gameId?: string
    ): void => {
      const prev = previousRoomStateRef.current;
      if (
        (prev === ROOM_STATES.FINISHED || prev === ROOM_STATES.RUNNING) &&
        nextState === ROOM_STATES.IDLE &&
        gameId
      ) {
        navigateIfNeeded(getGamePath(gameId));
      }
      previousRoomStateRef.current = nextState;
    };

    const handleConnect = (): void => {
      setRejoinSettled(false);

      const name = window.localStorage.getItem(LOCAL_STORAGE_KEY.USERNAME);
      if (name) {
        emitEvent(EVENTS.PLAYER_RENAME, { name });
      }

      emitEvent(EVENTS.ROOM_REJOIN, null, res => {
        if (!active) return;
        if (res.ok && res.room) {
          setCurrentRoom(res.room);
          previousRoomStateRef.current = res.room.state;
          setRejoinSettled(true);
          if (res.room.state === ROOM_STATES.IDLE) {
            navigateIfNeeded(getGamePath(res.room.game), { replace: true });
          } else if (
            !isGameBoardPathnameForGame(
              locationRef.current.pathname,
              res.room.game
            )
          ) {
            navigateIfNeeded(getGameBoardPath(res.room.game), {
              replace: true,
            });
          }
          return;
        }

        previousRoomStateRef.current = null;
        setRejoinSettled(true);
        const { pathname } = locationRef.current;
        if (isCatalogPathname(pathname) || !isGameBoardPathname(pathname)) {
          return;
        }

        const gameId = getGameIdFromPathname(pathname);
        if (gameId) {
          navigateIfNeeded(getGamePath(gameId), { replace: true });
        }
      });
    };

    listen(EVENTS.CONNECT, handleConnect);
    if (isSocketConnected()) {
      handleConnect();
    }

    listen(EVENTS.ROOMS_LIST, (nextRooms): void => {
      setRooms(prevRooms => {
        const changed = JSON.stringify(prevRooms) !== JSON.stringify(nextRooms);
        return changed ? nextRooms : prevRooms;
      });

      const socketId = getSocketId();
      const updatedCurrentRoom = nextRooms.find(
        room =>
          room.players.some(player => player.id === socketId) ||
          room.spectators.some(spectator => spectator.id === socketId)
      );

      if (updatedCurrentRoom) {
        setCurrentRoom(prev =>
          prev &&
          prev.id === updatedCurrentRoom.id &&
          updatedCurrentRoom.state !== ROOM_STATES.IDLE
            ? { ...prev, spectators: updatedCurrentRoom.spectators }
            : updatedCurrentRoom
        );
        navigateToLobbyIfNeeded(
          updatedCurrentRoom.state,
          updatedCurrentRoom.game
        );
      } else {
        previousRoomStateRef.current = null;
        setCurrentRoom(null);
      }
    });

    listen(EVENTS.ROOM_CLOSED, (): void => {
      previousRoomStateRef.current = null;
      setCurrentRoom(null);
    });

    listen(EVENTS.ROOM_SPECTATE_ENDED, (): void => {
      previousRoomStateRef.current = null;
      setCurrentRoom(prev => {
        if (prev) {
          navigateIfNeeded(getGamePath(prev.game), { replace: true });
        }
        return null;
      });
    });

    listen(EVENTS.GAME_STARTED, ({ room }: RoomPayload): void => {
      previousRoomStateRef.current = room.state;
      setCurrentRoom(room);
      navigateIfNeeded(getGameBoardPath(room.game));
    });

    listen(
      EVENTS.GAME_STATE_UPDATE,
      ({ state }: GameStateUpdatePayload): void => {
        setCurrentRoom(prev => (prev && prev.id === state.id ? state : prev));
        navigateToLobbyIfNeeded(state.state, state.game);
      }
    );

    listen(EVENTS.NOTIFICATION, ({ type, data }: ServerNotification): void => {
      const name = window.localStorage.getItem(LOCAL_STORAGE_KEY.USERNAME);
      const isCurrentUser = name === data;

      if (type === NOTIFICATION_TYPES.PLAYER_KICKED) {
        if (isCurrentUser) {
          showSnackbar(translation.notifications.youWereKicked);
        } else {
          showSnackbar(translation.notifications.playerKicked(data));
        }
        return;
      }

      if (isCurrentUser) return;

      switch (type) {
        case NOTIFICATION_TYPES.PLAYER_JOINED:
          showSnackbar(translation.notifications.playerJoined(data));
          break;
        case NOTIFICATION_TYPES.PLAYER_LEFT:
          showSnackbar(translation.notifications.playerLeft(data));
          break;
        case NOTIFICATION_TYPES.CLOSE_ROOM:
          showSnackbar(translation.notifications.roomClosed(data));
          break;
        case NOTIFICATION_TYPES.RETURN_TO_LOBBY:
          showSnackbar(translation.notifications.returnedToLobby(data));
          break;
        default:
          break;
      }
    });

    listen(EVENTS.GAME_ERROR, (payload: GameErrorPayload): void => {
      showSnackbar(
        resolveErrorMessage(payload.code, translation) ||
          `Error: ${payload.code}`
      );
    });

    listen(EVENTS.ONLINE_COUNT, (online: number): void => {
      setOnline(online);
    });
    return () => {
      active = false;
      unsubscribeCatalog();
      for (const cleanup of cleanups) cleanup();
    };
  }, []);
}
