import type { AppServer } from '../../types/index.js';
import { getPendingDisconnect } from '../connection/connection.store.js';
import { getActiveRoom, updateRoomsList } from '../room/room.service.js';

function renameRoomMember(playerId: string, name: string): void {
  const room = getActiveRoom(playerId);
  const member =
    room?.players.find(player => player.id === playerId) ??
    room?.spectators.find(player => player.id === playerId);
  if (member) member.name = name;
}

/** Apply a new username to every live or reconnecting connection of the user. */
export function renamePlayer(
  io: AppServer,
  userId: string,
  name: string
): void {
  for (const socket of io.sockets.sockets.values()) {
    if (socket.data.userId !== userId) continue;
    socket.data.player.name = name;
    renameRoomMember(socket.id, name);
  }

  const pending = getPendingDisconnect(userId);
  if (pending) {
    pending.player.name = name;
    renameRoomMember(pending.oldSocketId, name);
  }

  updateRoomsList(io);
}
