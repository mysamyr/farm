import { ERROR } from '@game/shared/constants';

import { LogLevel } from '../constants/index.js';
import { getSessionUserId } from '../features/auth/index.js';
import { getPlayerIdentity } from '../features/profile/profile.service.js';
import { log } from '../services/logger.js';
import type { AppSocket } from '../types/index.js';

/** Only signed-in users may open a socket; identity comes from the session cookie. */
export async function authenticateSocket(
  socket: AppSocket,
  next: (error?: Error) => void
): Promise<void> {
  try {
    const userId = await getSessionUserId(socket.handshake.headers.cookie);
    const profile = userId ? await getPlayerIdentity(userId) : null;
    // A recovered socket keeps its previous data and rooms, so its owner must match.
    const isForeign =
      socket.recovered && socket.data.userId !== undefined
        ? socket.data.userId !== profile?.id
        : false;

    if (!profile || isForeign) {
      log(LogLevel.WARN, 'socket:rejected', {
        socketId: socket.id,
        reason: 'not_authenticated',
      });
      next(new Error(ERROR.NOT_AUTHENTICATED));
      return;
    }

    socket.data.userId = profile.id;
    socket.data.player = { id: socket.id, name: profile.username ?? '' };
    next();
  } catch (error) {
    log(LogLevel.ERROR, 'socket:auth:error', { error: String(error) });
    next(new Error('Socket authentication failed'));
  }
}
