import { vi } from 'vitest';

import type { GameHandlerContext } from '@game/shared/engine';
import type { BaseRoom, SocketAck } from '@game/shared/types';

type ActionHandler = (
  ctx: GameHandlerContext,
  payload: { roomId: string; action: { type: string } },
  ack: (response: SocketAck) => void
) => void;

/** Sends actions to a game's `handleAction` and records what it emits. */
export function createGameContext(
  handleAction: ActionHandler,
  room: BaseRoom | null
) {
  const socketData = new Map<string, unknown>();
  const emitToRoom = vi.fn<GameHandlerContext['emitToRoom']>();
  const emitToSocket = vi.fn<GameHandlerContext['emitToSocket']>();
  const emitGameState = vi.fn<GameHandlerContext['emitGameState']>();

  return {
    emitToRoom,
    emitToSocket,
    emitGameState,
    act(
      socketId: string,
      action: { type: string; [key: string]: unknown }
    ): SocketAck | undefined {
      let response: SocketAck | undefined;
      handleAction(
        {
          socketId,
          on: () => {},
          emitToRoom,
          emitToSocket,
          emitGameState,
          getRoomById: () => room,
          kickPlayer: () => false,
          log: () => {},
          getSocketData: key => socketData.get(`${socketId}:${key}`),
          setSocketData: (key, value) => {
            socketData.set(`${socketId}:${key}`, value);
          },
        },
        { roomId: room?.id ?? 'missing', action },
        ack => {
          response = ack;
        }
      );
      return response;
    },
  };
}
