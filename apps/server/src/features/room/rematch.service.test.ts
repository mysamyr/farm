import { ANIMALS } from '@game/game-farm/shared';
import {
  ERROR,
  EVENTS,
  GameId,
  NOTIFICATION_TYPES,
  REMATCH_TIMEOUT_MS,
  ROOM_STATES,
} from '@game/shared/constants';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { prisma } from '../../test/fake-db.js';
import { clearRooms, createTestServer } from '../../test/harness.js';
import { getStatistics } from '../statistics/statistics.service.js';

let server: ReturnType<typeof createTestServer>;
let anna: ReturnType<typeof server.connect>;
let ben: ReturnType<typeof server.connect>;

beforeEach(() => {
  vi.useFakeTimers();
  server = createTestServer();
  anna = server.connect('Anna');
  ben = server.connect('Ben');
});
afterEach(() => {
  clearRooms();
  vi.useRealTimers();
});

describe('starting a game', () => {
  it('waits until every player is ready', async () => {
    const room = await server.createRoom(GameId.farm, [anna, ben]);
    const { id: roomId } = room;

    expect((await anna.request(EVENTS.GAME_START, { roomId })).ok).toBe(true);
    expect(room.state).toBe(ROOM_STATES.IDLE);
    expect(room.vote).toEqual({ readyPlayerIds: [anna.id] });

    expect((await ben.request(EVENTS.GAME_REMATCH, { roomId })).ok).toBe(true);
    expect(room).toMatchObject({
      state: ROOM_STATES.RUNNING,
      startedAt: Date.now(),
    });
    expect(room.vote).toBeUndefined();
    for (const { id } of [anna, ben]) {
      expect(server.sent(EVENTS.GAME_STARTED, id)).toHaveLength(1);
    }
  });

  it('is limited to the owner of a room with enough players', async () => {
    const { id: roomId } = await server.createRoom(GameId.farm, [anna]);
    const start = async (client: typeof anna, id = roomId) =>
      (await client.request(EVENTS.GAME_START, { roomId: id })).error;

    expect(await start(anna, 'gone')).toBe(ERROR.ROOM_NOT_FOUND);
    expect(await start(anna)).toBe(ERROR.CANNOT_START);
    await ben.request(EVENTS.ROOM_JOIN, { roomId });
    expect(await start(ben)).toBe(ERROR.NOT_OWNER);
  });

  it('is called off when a player declines', async () => {
    const room = await server.createRoom(GameId.farm, [anna, ben]);
    const { id: roomId } = room;
    await anna.request(EVENTS.GAME_START, { roomId });

    expect(
      (await ben.request(EVENTS.GAME_REMATCH_DECLINE, { roomId })).ok
    ).toBe(true);
    expect(room.vote).toBeUndefined();
    expect(
      (await ben.request(EVENTS.GAME_REMATCH_DECLINE, { roomId })).ok
    ).toBe(true);
  });

  it('proceeds when the last undecided player leaves', async () => {
    const cara = server.connect('Cara');
    const room = await server.createRoom(GameId.farm, [anna, ben, cara]);
    const { id: roomId } = room;
    await anna.request(EVENTS.GAME_START, { roomId });
    await ben.request(EVENTS.GAME_REMATCH, { roomId });

    await cara.request(EVENTS.ROOM_LEAVE, { roomId });

    expect(room.state).toBe(ROOM_STATES.RUNNING);
    expect(room.players).toHaveLength(2);
  });

  it('is called off when too few players remain', async () => {
    const room = await server.createRoom(GameId.farm, [anna, ben]);
    await anna.request(EVENTS.GAME_START, { roomId: room.id });

    await ben.request(EVENTS.ROOM_LEAVE, { roomId: room.id });

    expect(room.state).toBe(ROOM_STATES.IDLE);
    expect(room.vote).toBeUndefined();
  });
});

describe('restarting a running game', () => {
  it('expires without enough votes', async () => {
    const room = await server.startGame(GameId.farm, [anna, ben]);

    await anna.request(EVENTS.GAME_REMATCH, { roomId: room.id });
    expect(room.vote).toEqual({
      expiresAt: Date.now() + REMATCH_TIMEOUT_MS,
      readyPlayerIds: [anna.id],
    });

    vi.advanceTimersByTime(REMATCH_TIMEOUT_MS - 1);
    expect(room.vote).toBeDefined();
    vi.advanceTimersByTime(1);
    expect(room.vote).toBeUndefined();
    expect(room.state).toBe(ROOM_STATES.RUNNING);
  });

  it('restarts once everyone agrees', async () => {
    const room = await server.startGame(GameId.farm, [anna, ben]);
    const { startedAt } = room;
    vi.advanceTimersByTime(1000);

    for (const client of [anna, ben]) {
      await client.request(EVENTS.GAME_REMATCH, { roomId: room.id });
    }

    expect(room.startedAt).toBe(startedAt! + 1000);
    expect(server.sent(EVENTS.GAME_STARTED, anna.id)).toHaveLength(2);
  });

  it('counts each player once', async () => {
    const room = await server.startGame(GameId.farm, [anna, ben]);

    await anna.request(EVENTS.GAME_REMATCH, { roomId: room.id });
    await anna.request(EVENTS.GAME_REMATCH, { roomId: room.id });

    expect(room.vote?.readyPlayerIds).toEqual([anna.id]);
  });
});

describe('after a game', () => {
  async function finish() {
    const cara = server.connect('Cara');
    const room = await server.startGame(GameId.farm, [anna, ben, cara]);
    const winner = [anna, ben, cara].find(
      ({ id }) => id === (room as unknown as { order: string[] }).order[0]
    )!;
    Object.assign(
      room.players.find(({ id }) => id === winner.id)!,
      {
        animals: {
          [ANIMALS.DUCK]: 1,
          [ANIMALS.GOAT]: 1,
          [ANIMALS.PIG]: 1,
          [ANIMALS.HORSE]: 1,
          [ANIMALS.COW]: 1,
        },
      }
    );
    await winner.request(EVENTS.GAME_ACTION, {
      roomId: room.id,
      action: { type: 'ROLL_DICE' },
    });
    return { room, winner, cara };
  }

  it('opens a vote for the next match', async () => {
    // Highest roll, so no fox or bear takes the winning animals.
    vi.spyOn(Math, 'random').mockReturnValue(0.9999);
    const { room, winner, cara } = await finish();

    expect(room).toMatchObject({
      state: ROOM_STATES.FINISHED,
      winner: winner.id,
      vote: { readyPlayerIds: [] },
    });
    for (const client of [anna, ben, cara]) {
      await client.request(EVENTS.GAME_REMATCH, { roomId: room.id });
    }
    expect(room.state).toBe(ROOM_STATES.RUNNING);
    expect(room.winner).toBeUndefined();
  });

  it('records each result once for a completed match', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9999);
    const { room, winner, cara } = await finish();
    await ben.request(EVENTS.GAME_ACTION, {
      roomId: room.id,
      action: { type: 'SEND_EMOTE', emoteId: 'fire' },
    });

    expect(prisma.multiplayerMatch.create).toHaveBeenCalledExactlyOnceWith({
      data: {
        gameId: GameId.farm,
        finishedAt: new Date(),
        durationMs: 0n,
        players: 3,
        participants: {
          create: [anna, ben, cara].map(client => ({
            userId: client.userId,
            outcome: client === winner ? 'WIN' : 'LOSS',
          })),
        },
      },
    });
  });

  it('records a forfeit against the original accounts after a reconnect', async () => {
    const room = await server.startGame(GameId.farm, [anna, ben]);
    anna.disconnect();
    server.connect('Anna', anna.userId);
    vi.advanceTimersByTime(5_000);

    await ben.request(EVENTS.ROOM_LEAVE, { roomId: room.id });

    expect(prisma.multiplayerMatch.create).toHaveBeenCalledExactlyOnceWith({
      data: {
        gameId: GameId.farm,
        finishedAt: new Date(),
        durationMs: 5_000n,
        players: 2,
        participants: {
          create: [
            { userId: anna.userId, outcome: 'AUTO_WIN' },
            { userId: ben.userId, outcome: 'LOSS' },
          ],
        },
      },
    });
  });

  it('lets a statistics read wait for the match being saved', async () => {
    let saved!: () => void;
    prisma.multiplayerMatch.create.mockReturnValueOnce(
      new Promise<void>(resolve => (saved = resolve))
    );
    vi.spyOn(Math, 'random').mockReturnValue(0.9999);
    const { winner } = await finish();

    const read = getStatistics(winner.userId, { page: 1, limit: 10 });
    await Promise.resolve();
    expect(prisma.$transaction).not.toHaveBeenCalled();

    saved();
    await read;
    expect(prisma.$transaction).toHaveBeenCalledOnce();
  });

  // Known bug: every action in a finished room starts the vote again.
  it.fails('keeps the votes when someone sends an emote', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9999);
    const { room } = await finish();
    await anna.request(EVENTS.GAME_REMATCH, { roomId: room.id });

    await ben.request(EVENTS.GAME_ACTION, {
      roomId: room.id,
      action: { type: 'SEND_EMOTE', emoteId: 'fire' },
    });

    expect(room.vote?.readyPlayerIds).toEqual([anna.id]);
  });

  it('returns everyone to the lobby when a player declines', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9999);
    const { room } = await finish();

    await ben.request(EVENTS.GAME_REMATCH_DECLINE, { roomId: room.id });

    expect(room.state).toBe(ROOM_STATES.IDLE);
    expect(server.sent(EVENTS.NOTIFICATION, room.id).at(-1)).toEqual({
      type: NOTIFICATION_TYPES.RETURN_TO_LOBBY,
      data: 'Ben',
    });
  });
});

describe('returning to the lobby', () => {
  it('sends spectators away and clears the match', async () => {
    const eve = server.connect('Eve');
    const room = await server.startGame(GameId.farm, [anna, ben]);
    await eve.request(EVENTS.ROOM_SPECTATE, { roomId: room.id });

    expect(
      (await anna.request(EVENTS.GAME_RETURN_TO_LOBBY, { roomId: room.id })).ok
    ).toBe(true);

    expect(room).toMatchObject({ state: ROOM_STATES.IDLE, spectators: [] });
    expect(room).not.toHaveProperty('startedAt');
    expect(server.sent(EVENTS.ROOM_SPECTATE_ENDED, eve.id)).toHaveLength(1);
    expect(server.members(room.id)).not.toContain(eve.id);
    expect(prisma.multiplayerMatch.create).not.toHaveBeenCalled();
  });
});

it.each([
  EVENTS.GAME_REMATCH,
  EVENTS.GAME_REMATCH_DECLINE,
  EVENTS.GAME_RETURN_TO_LOBBY,
])('%s needs an existing room and one of its players', async event => {
  const { id: roomId } = await server.startGame(GameId.farm, [anna, ben]);
  const eve = server.connect('Eve');

  expect((await eve.request(event, { roomId: 'gone' })).error).toBe(
    ERROR.ROOM_NOT_FOUND
  );
  expect((await eve.request(event, { roomId })).error).toBe(
    ERROR.PLAYER_NOT_FOUND
  );
});

it.each([EVENTS.GAME_REMATCH, EVENTS.GAME_RETURN_TO_LOBBY])(
  '%s is refused in an idle room',
  async event => {
    const { id: roomId } = await server.createRoom(GameId.farm, [anna, ben]);

    expect((await anna.request(event, { roomId })).error).toBe(
      ERROR.GAME_NOT_RUNNING
    );
  }
);
