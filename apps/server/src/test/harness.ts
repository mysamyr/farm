import type { GameId } from '@game/shared/constants';
import { EVENTS } from '@game/shared/constants';
import type { BaseRoom, SocketAck } from '@game/shared/types';

import { registerChatFeature } from '../features/chat/index.js';
import { registerConnection } from '../features/connection/index.js';
import { registerRoomFeature } from '../features/room/index.js';
import {
  deleteRoom,
  getActiveRoom,
  listRooms,
} from '../features/room/room.service.js';
import { registerAllGameFeatures } from '../games/index.js';
import type { AppServer, AppSocket } from '../types/index.js';

type Emitted = { to: string | null; event: string; payload: unknown };
type Listener = (...args: unknown[]) => void;

export type TestAck = SocketAck & Record<string, unknown>;

let nextId = 0;
const ACK_MICROTASKS = 20;

class FakeServerSocket {
  readonly data: { userId: string; player: { id: string; name: string } };
  readonly handshake = { headers: {}, address: '127.0.0.1' };
  readonly emitted: Omit<Emitted, 'to'>[] = [];
  private readonly listeners = new Map<string, Listener[]>();

  constructor(
    readonly id: string,
    userId: string,
    name: string,
    private readonly rooms: Map<string, Set<string>>
  ) {
    this.data = { userId, player: { id, name } };
  }

  on(event: string, listener: Listener): void {
    this.listeners.set(event, [...(this.listeners.get(event) ?? []), listener]);
  }

  emit(event: string, payload: unknown): void {
    this.emitted.push({ event, payload });
  }

  join(roomId: string): void {
    this.rooms.set(roomId, (this.rooms.get(roomId) ?? new Set()).add(this.id));
  }

  leave(roomId: string): void {
    this.rooms.get(roomId)?.delete(this.id);
  }

  trigger(event: string, ...args: unknown[]): void {
    for (const listener of this.listeners.get(event) ?? []) listener(...args);
  }
}

/** Runs the real feature handlers against an in-memory Socket.IO server. */
export function createTestServer() {
  const emitted: Emitted[] = [];
  const sockets = new Map<string, FakeServerSocket>();
  const rooms = new Map<string, Set<string>>();
  const io = {
    engine: {
      get clientsCount() {
        return sockets.size;
      },
    },
    sockets: { sockets, adapter: { rooms } },
    emit: (event: string, payload: unknown) => {
      emitted.push({ to: null, event, payload });
    },
    to: (target: string) => ({
      emit: (event: string, payload: unknown) => {
        emitted.push({ to: target, event, payload });
      },
    }),
  } as unknown as AppServer;

  function connect(name: string, userId = `user-${++nextId}`) {
    const socket = new FakeServerSocket(
      `socket-${++nextId}`,
      userId,
      name,
      rooms
    );
    sockets.set(socket.id, socket);
    const appSocket = socket as unknown as AppSocket;
    registerConnection(io, appSocket);
    registerRoomFeature(io, appSocket);
    registerChatFeature(io, appSocket);
    registerAllGameFeatures(io, appSocket);

    return {
      id: socket.id,
      userId,
      socket,
      appSocket,
      /** Some handlers await a DB lookup first; microtasks keep this independent of fake timers. */
      async request(event: string, payload: unknown): Promise<TestAck> {
        let response: TestAck | undefined;
        socket.trigger(event, payload, (ack: TestAck) => {
          response = ack;
        });
        for (let tick = 0; !response && tick < ACK_MICROTASKS; tick++) {
          await Promise.resolve();
        }
        if (!response) throw new Error(`"${event}" was not acknowledged`);
        return response;
      },
      disconnect(): void {
        sockets.delete(socket.id);
        for (const members of rooms.values()) members.delete(socket.id);
        socket.trigger(EVENTS.DISCONNECT, 'transport close');
      },
    };
  }

  type Client = ReturnType<typeof connect>;

  /** The first client owns the room, the others join it. */
  async function createRoom(
    game: GameId,
    clients: Client[]
  ): Promise<BaseRoom> {
    const [owner, ...guests] = clients;
    await owner!.request(EVENTS.ROOM_CREATE, {
      game,
      name: `Room ${++nextId}`,
    });
    const room = getActiveRoom(owner!.id)!;
    for (const guest of guests) {
      await guest.request(EVENTS.ROOM_JOIN, { roomId: room.id });
    }
    return room;
  }

  async function startGame(game: GameId, clients: Client[]): Promise<BaseRoom> {
    const room = await createRoom(game, clients);
    const [owner, ...guests] = clients;
    await owner!.request(EVENTS.GAME_START, { roomId: room.id });
    for (const guest of guests) {
      await guest.request(EVENTS.GAME_REMATCH, { roomId: room.id });
    }
    return room;
  }

  return {
    io,
    connect,
    createRoom,
    startGame,
    /** Payloads sent for an event, optionally only those addressed to a target. */
    sent: (event: string, to?: string) =>
      emitted
        .filter(item => item.event === event && (!to || item.to === to))
        .map(item => item.payload),
    members: (roomId: string) => [...(rooms.get(roomId) ?? [])],
  };
}

/** Rooms are module-level state, so every test must start without them. */
export function clearRooms(): void {
  for (const room of listRooms()) deleteRoom(room.id);
}
