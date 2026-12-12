import { type ReactNode, useEffect, useRef, useState } from 'react';

import { Button } from '@game/client-core/components';
import { useLanguage, useRoom, useSnackbar } from '@game/client-core/hooks';
import { leaveRoomAcknowledged } from '@game/client-core/socket';
import { resolveErrorMessage } from '@game/client-core/utils';
import { ROOM_STATES } from '@game/shared/constants';
import { useNavigate } from 'react-router-dom';

import { getGameBoardPath, getGamePath } from '../constants/index.js';

export function SinglePlayerEntry({ children }: { children: ReactNode }) {
  const { currentRoom, setCurrentRoom } = useRoom();
  const { translation } = useLanguage();
  const { showSnackbar } = useSnackbar();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);
  const [failedRoom, setFailedRoom] = useState<typeof currentRoom>(null);
  const mounted = useRef(true);
  const inFlight = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const room = currentRoom ?? failedRoom;

  async function leaveAndPlay() {
    if (!room || inFlight.current) return;
    inFlight.current = true;
    setLeaving(true);
    try {
      const response = await leaveRoomAcknowledged(room.id);
      if (!mounted.current) return;
      if (!response.ok) {
        setFailedRoom(room);
        showSnackbar(resolveErrorMessage(response.error, translation));
        return;
      }
      setCurrentRoom(previous => (previous?.id === room.id ? null : previous));
      setFailedRoom(null);
    } catch (error) {
      console.warn('Single-player room handoff failed', error);
      if (mounted.current) {
        setFailedRoom(room);
        showSnackbar(translation.singlePlayer.leaveFailed);
      }
    } finally {
      inFlight.current = false;
      if (mounted.current) setLeaving(false);
    }
  }

  if (!room && !leaving) return <>{children}</>;

  return (
    <section aria-busy={leaving}>
      <p>{translation.singlePlayer.leaveRoom}</p>
      <Button
        disabled={leaving}
        onClick={() => {
          if (!room) return;
          void navigate(
            room.state === ROOM_STATES.IDLE
              ? getGamePath(room.game)
              : getGameBoardPath(room.game),
            { replace: true }
          );
        }}
      >
        {translation.cancel}
      </Button>
      <Button
        disabled={leaving}
        onClick={() => {
          void leaveAndPlay();
        }}
      >
        {translation.singlePlayer.leaveAndPlay}
      </Button>
    </section>
  );
}
