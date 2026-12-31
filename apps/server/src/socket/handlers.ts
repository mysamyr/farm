import { EVENTS } from '@game/shared/constants';

import { registerChatFeature } from '../features/chat/index.js';
import { registerConnection } from '../features/connection/index.js';
import { registerRoomFeature } from '../features/room/index.js';
import { registerAllGameFeatures } from '../games/index.js';

import type { AppServer, AppSocket } from '../types/index.js';

import { authenticateSocket } from './auth.js';

export function registerSocketHandlers(io: AppServer): void {
  io.use((socket: AppSocket, next) => {
    void authenticateSocket(socket, next);
  });

  io.on(EVENTS.CONNECTION, (socket: AppSocket) => {
    registerConnection(io, socket);
    registerRoomFeature(io, socket);
    registerChatFeature(io, socket);

    registerAllGameFeatures(io, socket);
  });
}
