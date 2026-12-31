import { EVENTS, GameId } from '@game/shared/constants';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { clearRooms, createTestServer } from '../../test/harness.js';

import { getPendingDisconnect } from '../connection/connection.store.js';

import { renamePlayer } from './player.service.js';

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

it('renames live, spectating and disconnected players', async () => {
  const { anna, ben, room } = await startMatch();
  const eve = server.connect('Eve');
  await eve.request(EVENTS.ROOM_SPECTATE, { roomId: room.id });
  ben.disconnect();

  renamePlayer(server.io, anna.userId, 'Ann');
  renamePlayer(server.io, ben.userId, 'Benny');
  renamePlayer(server.io, eve.userId, 'Eva');

  expect(anna.socket.data.player.name).toBe('Ann');
  expect(room.players.map(({ name }) => name)).toEqual(['Ann', 'Benny']);
  expect(room.spectators[0]!.name).toBe('Eva');
  expect(getPendingDisconnect(ben.userId)?.player.name).toBe('Benny');
});
