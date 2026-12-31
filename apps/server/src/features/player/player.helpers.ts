import type { BaseRoom } from '@game/shared/types';

import type { AppSocket } from '../../types/index.js';

export function checkIfPlayerAlreadyInRoom(
  room: BaseRoom,
  socket: AppSocket
): boolean {
  for (const player of room.players) {
    if (player.name === socket.data.player.name) {
      return true;
    }
  }
  return false;
}
