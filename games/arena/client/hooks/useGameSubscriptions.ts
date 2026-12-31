import { useEffect, useRef } from 'react';

import { useIdentity, useRoom } from '@game/client-core/hooks';
import { subscribe, unsubscribe } from '@game/client-core/socket';

import { EVENTS, GameId, NOTIFICATION_TYPES } from '@game/shared/constants';
import type {
  GameStateUpdatePayload,
  ServerNotification,
} from '@game/shared/types';

type UseGameSubscriptionsArgs = {
  onCurrentUserWon: () => void;
};

export function useGameSubscriptions({
  onCurrentUserWon,
}: UseGameSubscriptionsArgs): void {
  const { currentRoom, setCurrentRoom } = useRoom();
  const { identity } = useIdentity();
  const identityRef = useRef(identity);
  const currentRoomRef = useRef(currentRoom);
  const onCurrentUserWonRef = useRef(onCurrentUserWon);

  identityRef.current = identity;
  currentRoomRef.current = currentRoom;
  onCurrentUserWonRef.current = onCurrentUserWon;

  useEffect(() => {
    const handleGameUpdate = ({ state }: GameStateUpdatePayload): void => {
      setCurrentRoom(state);
    };

    const handleNotification = ({ type, data }: ServerNotification): void => {
      if (currentRoomRef.current?.game !== GameId.arena) {
        return;
      }

      if (type === NOTIFICATION_TYPES.GAME_FINISHED) {
        const isCurrentUser = identityRef.current?.username === data;

        if (isCurrentUser) {
          onCurrentUserWonRef.current();
        }
        return;
      }
    };

    subscribe(EVENTS.GAME_STATE_UPDATE, handleGameUpdate);
    subscribe(EVENTS.NOTIFICATION, handleNotification);

    return () => {
      unsubscribe(EVENTS.GAME_STATE_UPDATE, handleGameUpdate);
      unsubscribe(EVENTS.NOTIFICATION, handleNotification);
    };
  }, [setCurrentRoom]);
}
