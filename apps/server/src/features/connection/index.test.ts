import {
  EVENTS,
  GameId,
  NOTIFICATION_TYPES,
  ROOM_STATES,
} from '@game/shared/constants';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { clearRooms, createTestServer } from '../../test/harness.js';
import { getRoomById } from '../room/room.service.js';

import { getPendingDisconnect } from './connection.store.js';

const GRACE_PERIOD_MS = 30_000;

let server: ReturnType<typeof createTestServer>;

beforeEach(() => {
  vi.useFakeTimers();
  server = createTestServer();
});
afterEach(() => {
  vi.runAllTimers();
  clearRooms();
  vi.useRealTimers();
});

async function startMatch() {
  const anna = server.connect('Anna');
  const ben = server.connect('Ben');
  return { anna, ben, room: await server.startGame(GameId.farm, [anna, ben]) };
}

it('announces how many people are online', () => {
  server.connect('Anna');
  const ben = server.connect('Ben');
  ben.disconnect();

  expect(server.sent(EVENTS.ONLINE_COUNT)).toEqual([1, 2, 1]);
});

it('removes a player from an idle room at once', async () => {
  const anna = server.connect('Anna');
  const ben = server.connect('Ben');
  const room = await server.createRoom(GameId.farm, [anna, ben]);

  ben.disconnect();

  expect(room.players.map(({ id }) => id)).toEqual([anna.id]);
  expect(getPendingDisconnect(ben.userId)).toBeUndefined();
});

it('keeps a seat during a match for 30 seconds', async () => {
  const { anna, ben, room } = await startMatch();

  ben.disconnect();
  vi.advanceTimersByTime(GRACE_PERIOD_MS - 1);
  expect(room.players).toHaveLength(2);

  vi.advanceTimersByTime(1);
  expect(room).toMatchObject({ state: ROOM_STATES.FINISHED, winner: anna.id });
  expect(server.sent(EVENTS.NOTIFICATION, room.id)).toContainEqual({
    type: NOTIFICATION_TYPES.PLAYER_LEFT,
    data: 'Ben',
  });
});

it('moves the seat, ownership, vote and messages to the new connection', async () => {
  const { anna, room } = await startMatch();
  const { id: roomId } = room;
  await anna.request(EVENTS.CHAT_SEND, { roomId, text: 'brb' });
  await anna.request(EVENTS.GAME_REMATCH, { roomId });

  anna.disconnect();
  const back = server.connect('Anna', anna.userId);
  vi.advanceTimersByTime(GRACE_PERIOD_MS);

  expect(room.players.map(({ id }) => id)).toContain(back.id);
  expect(room.ownerId).toBe(back.id);
  expect((room as unknown as { order: string[] }).order).toContain(back.id);
  expect(server.members(roomId)).toContain(back.id);
  expect(
    (await back.request(EVENTS.CHAT_HISTORY, { roomId })).messages
  ).toMatchObject([{ authorId: back.id, text: 'brb' }]);
  expect(getPendingDisconnect(anna.userId)).toBeUndefined();
});

it('handles a second disconnect after a reconnect', async () => {
  const { ben, room } = await startMatch();

  ben.disconnect();
  const back = server.connect('Ben', ben.userId);
  back.disconnect();
  vi.advanceTimersByTime(GRACE_PERIOD_MS);

  expect(room.players).toHaveLength(1);
});

it('returns a spectator to the match', async () => {
  const { room } = await startMatch();
  const eve = server.connect('Eve');
  await eve.request(EVENTS.ROOM_SPECTATE, { roomId: room.id });

  eve.disconnect();
  const back = server.connect('Eve', eve.userId);

  expect(room.spectators).toEqual([{ id: back.id, name: 'Eve' }]);
});

it('blocks a player who was kicked while away', async () => {
  const { anna, ben, room } = await startMatch();

  ben.disconnect();
  await anna.request(EVENTS.ROOM_KICK, { roomId: room.id, playerId: ben.id });

  expect(room.players).toHaveLength(1);
  expect(room.blacklist).toEqual([ben.userId]);
});

it('deletes the room when everyone stays away', async () => {
  const { anna, ben, room } = await startMatch();

  anna.disconnect();
  ben.disconnect();
  vi.advanceTimersByTime(GRACE_PERIOD_MS);

  expect(getRoomById(room.id)).toBeNull();
});
