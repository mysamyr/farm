import { ERROR, EVENTS } from '@game/shared/constants';
import type {
  CoreClientToServerEvents,
  CoreServerToClientEvents,
  SocketAck,
} from '@game/shared/types';
import { io, Socket } from 'socket.io-client';

import { useIdentityStore } from '../store/index.js';

// Base socket with core events only.
// Game-specific events are handled via type assertions in game packages.
// The server identifies the player by the session cookie, so the socket stays
// closed until the shell has a signed-in identity.
type ClientToServerEvents = CoreClientToServerEvents;
type ServerToClientEvents = CoreServerToClientEvents;

const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io({
  autoConnect: false,
});

export function getSocketId(): string | null {
  return socket.id || null;
}

export function isSocketConnected(): boolean {
  return socket.connected;
}

function isSocketAck(value: unknown): value is SocketAck {
  return (
    typeof value === 'object' &&
    value !== null &&
    'ok' in value &&
    typeof value.ok === 'boolean' &&
    (!('error' in value) ||
      value.error === undefined ||
      Object.values(ERROR).some(error => error === value.error))
  );
}

export async function leaveRoomAcknowledged(
  roomId: string
): Promise<SocketAck> {
  if (!socket.connected) {
    throw new Error('Cannot leave a room while disconnected');
  }
  // Optional ack callbacks in the protocol are not inferred by emitWithAck.
  const response: unknown = await socket.volatile
    .timeout(10_000)
    .emitWithAck(EVENTS.ROOM_LEAVE, { roomId });
  if (!isSocketAck(response)) {
    throw new Error('Invalid room leave acknowledgment');
  }
  return response;
}

export function connectSocket(): void {
  if (!useIdentityStore.getState().identity) return;
  try {
    socket.connect();
  } catch (error) {
    console.warn('Socket connect failed', error);
  }
}

export function disconnectSocket(): void {
  socket.disconnect();
}

/**
 * Subscribe to connections refused by the server. Unlike network failures,
 * these are not retried by Socket.IO.
 */
export function subscribeRejected(handler: () => void): () => void {
  const handleError = (): void => {
    if (!socket.active) handler();
  };
  socket.on('connect_error', handleError);
  return () => {
    socket.off('connect_error', handleError);
  };
}

/**
 * Emit a core event. For game-specific events, use emitGameEvent.
 */
export function emitEvent<E extends keyof ClientToServerEvents>(
  event: E,
  ...args: Parameters<ClientToServerEvents[E]>
): void {
  socket.emit(event, ...args);
}

/**
 * Emit a game-specific event with typed payload and ack.
 * Game packages should wrap this with properly typed functions.
 */
export function emitGameEvent<TPayload, TAck>(
  event: string,
  payload: TPayload,
  ack?: (response: TAck) => void
): void {
  (socket.emit as (event: string, payload: unknown, ack?: unknown) => void)(
    event,
    payload,
    ack
  );
}

export function subscribe<E extends keyof ServerToClientEvents>(
  event: E,
  handler: (...args: Parameters<ServerToClientEvents[E]>) => void
): void {
  socket.on(event, handler as never);
}

export function unsubscribe<E extends keyof ServerToClientEvents>(
  event: E,
  handler: (...args: Parameters<ServerToClientEvents[E]>) => void
): void {
  socket.off(event, handler as never);
}

/**
 * Subscribe to a game-specific event.
 * Game packages should wrap this with properly typed functions.
 */
export function subscribeGameEvent<TPayload>(
  event: string,
  handler: (payload: TPayload) => void
): void {
  (socket.on as (event: string, handler: unknown) => void)(event, handler);
}

/**
 * Unsubscribe from a game-specific event.
 */
export function unsubscribeGameEvent<TPayload>(
  event: string,
  handler: (payload: TPayload) => void
): void {
  (socket.off as (event: string, handler: unknown) => void)(event, handler);
}
