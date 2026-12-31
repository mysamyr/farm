import { GAME_RULES } from '@game/game-arena/shared';
import {
  ERROR,
  EVENTS,
  GameId,
  NOTIFICATION_TYPES,
  ROOM_STATES,
} from '@game/shared/constants';
import type { BaseRoom } from '@game/shared/types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { gameRegistry } from '../../games/index.js';
import { prisma } from '../../services/db.js';
import { setGameEnabled } from '../../test/fake-db.js';
import { clearRooms, createTestServer } from '../../test/harness.js';

import { getRoomById, listRooms } from './room.service.js';

let server: ReturnType<typeof createTestServer>;

beforeEach(() => {
  server = createTestServer();
});
afterEach(clearRooms);

const lastRoomsList = () => server.sent(EVENTS.ROOMS_LIST).at(-1) as BaseRoom[];

describe('creating a room', () => {
  const payload = { game: GameId.farm, name: 'Barn' };

  it('makes the creator its owner and first player', async () => {
    const anna = server.connect('Anna');

    expect(await anna.request(EVENTS.ROOM_CREATE, payload)).toEqual({
      ok: true,
    });

    const [room] = listRooms();
    expect(room).toMatchObject({
      name: 'Barn',
      game: GameId.farm,
      ownerId: anna.id,
      state: ROOM_STATES.IDLE,
      players: [{ id: anna.id, name: 'Anna' }],
      isProtected: false,
    });
    expect(server.members(room!.id)).toEqual([anna.id]);
    expect(lastRoomsList()).toHaveLength(1);
  });

  it.each<[string, string, object, ERROR]>([
    ['an unknown game', 'Anna', { game: 'chess' }, ERROR.GAME_NOT_FOUND],
    [
      'a single-player game',
      'Anna',
      { game: GameId.shikaku },
      ERROR.GAME_NOT_FOUND,
    ],
    ['a user without a name', '', {}, ERROR.NO_USERNAME],
    [
      'a short name on a protected room',
      'Anna',
      { name: ' ab ', password: 'secret' },
      ERROR.INVALID_ROOM_NAME,
    ],
    [
      'a short password',
      'Anna',
      { password: 'abc' },
      ERROR.INVALID_ROOM_PASSWORD,
    ],
  ])('rejects %s', async (_name, player, override, error) => {
    const client = server.connect(player);

    expect(
      await client.request(EVENTS.ROOM_CREATE, { ...payload, ...override })
    ).toEqual({ ok: false, error });
    expect(listRooms()).toEqual([]);
  });

  it('requires a unique name within a game', async () => {
    await server.connect('Anna').request(EVENTS.ROOM_CREATE, payload);
    const ben = server.connect('Ben');

    expect((await ben.request(EVENTS.ROOM_CREATE, payload)).error).toBe(
      ERROR.ROOM_NAME_TAKEN
    );
    expect(
      (
        await ben.request(EVENTS.ROOM_CREATE, {
          ...payload,
          game: GameId.arena,
        })
      ).ok
    ).toBe(true);
  });

  it('allows one room at a time', async () => {
    const anna = server.connect('Anna');
    await anna.request(EVENTS.ROOM_CREATE, payload);

    expect(
      (await anna.request(EVENTS.ROOM_CREATE, { ...payload, name: 'Other' }))
        .error
    ).toBe(ERROR.ALREADY_IN_ROOM);
  });

  it('never sends the password to clients', async () => {
    const anna = server.connect('Anna');
    await anna.request(EVENTS.ROOM_CREATE, {
      ...payload,
      password: 'hunter22',
    });

    expect(lastRoomsList()[0]).toMatchObject({ isProtected: true });
    expect(JSON.stringify(server.sent(EVENTS.ROOMS_LIST))).not.toContain(
      'hunter22'
    );
    expect(
      JSON.stringify(await anna.request(EVENTS.ROOM_REJOIN, null))
    ).not.toContain('hunter22');
  });
});

describe('updating a room', () => {
  it('changes the name and merges the rules', async () => {
    const anna = server.connect('Anna');
    const room = await server.createRoom(GameId.arena, [anna]);

    expect(
      await anna.request(EVENTS.ROOM_UPDATE, {
        roomId: room.id,
        name: '  Pit  ',
        rules: { [GAME_RULES.PASSIVE_SKILL_COUNT]: 3 },
      })
    ).toEqual({ ok: true });
    expect(room.name).toBe('Pit');
    expect(room.rules).toEqual({
      [GAME_RULES.ZERO_COOLDOWN]: false,
      [GAME_RULES.PASSIVE_SKILL_COUNT]: 3,
    });
  });

  it('is limited to the owner, valid values and idle rooms', async () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const room = await server.createRoom(GameId.arena, [anna, ben]);
    const update = { roomId: room.id, name: 'Pit' };

    expect((await ben.request(EVENTS.ROOM_UPDATE, update)).error).toBe(
      ERROR.NOT_OWNER
    );
    expect(
      (await anna.request(EVENTS.ROOM_UPDATE, { ...update, name: 'x' })).error
    ).toBe(ERROR.INVALID_ROOM_NAME);
    expect(
      (await anna.request(EVENTS.ROOM_UPDATE, { ...update, roomId: 'gone' }))
        .error
    ).toBe(ERROR.ROOM_NOT_FOUND);
    for (const count of [-1, 1.5, 99, '2']) {
      expect(
        (
          await anna.request(EVENTS.ROOM_UPDATE, {
            roomId: room.id,
            rules: { [GAME_RULES.PASSIVE_SKILL_COUNT]: count },
          })
        ).ok
      ).toBe(false);
    }

    room.state = ROOM_STATES.RUNNING;
    expect((await anna.request(EVENTS.ROOM_UPDATE, update)).error).toBe(
      ERROR.GAME_IN_PROGRESS
    );
  });
});

describe('joining a room', () => {
  it('adds the player and tells the room', async () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const room = await server.createRoom(GameId.farm, [anna]);

    expect((await ben.request(EVENTS.ROOM_JOIN, { roomId: room.id })).ok).toBe(
      true
    );

    expect(room.players.map(({ name }) => name)).toEqual(['Anna', 'Ben']);
    expect(server.sent(EVENTS.NOTIFICATION, room.id)).toEqual([
      { type: NOTIFICATION_TYPES.PLAYER_JOINED, data: 'Ben' },
    ]);
  });

  it('asks for the password of a protected room', async () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    await anna.request(EVENTS.ROOM_CREATE, {
      game: GameId.farm,
      name: 'Secret',
      password: 'hunter22',
    });
    const roomId = listRooms()[0]!.id;

    for (const password of [undefined, 'wrong']) {
      expect(
        (await ben.request(EVENTS.ROOM_JOIN, { roomId, password })).error
      ).toBe(ERROR.WRONG_ROOM_PASSWORD);
    }
    expect(
      (await ben.request(EVENTS.ROOM_JOIN, { roomId, password: 'hunter22' })).ok
    ).toBe(true);
  });

  it('reports each reason for refusing', async () => {
    const anna = server.connect('Anna');
    const room = await server.createRoom(GameId.farm, [anna]);
    const join = async (name: string, roomId = room.id) =>
      (await server.connect(name).request(EVENTS.ROOM_JOIN, { roomId })).error;

    expect(await join('Ben', 'gone')).toBe(ERROR.ROOM_NOT_FOUND);
    expect(await join('')).toBe(ERROR.NO_USERNAME);
    expect(await join('Anna')).toBe(ERROR.NAME_TAKEN);
    expect(
      (await anna.request(EVENTS.ROOM_JOIN, { roomId: room.id })).error
    ).toBe(ERROR.ALREADY_IN_ROOM);

    const { maxPlayers } = gameRegistry.getConfig(GameId.farm);
    for (let i = room.players.length; i < maxPlayers; i++) {
      await join(`Guest ${i}`);
    }
    expect(await join('Late')).toBe(ERROR.ROOM_FULL);

    room.state = ROOM_STATES.RUNNING;
    expect(await join('Later')).toBe(ERROR.GAME_IN_PROGRESS);
  });
});

describe('spectating', () => {
  it('lets a visitor watch and leave a running game', async () => {
    const [anna, ben, eve] = ['Anna', 'Ben', 'Eve'].map(name =>
      server.connect(name)
    );
    const room = await server.startGame(GameId.farm, [anna!, ben!]);

    expect(
      await eve!.request(EVENTS.ROOM_SPECTATE, { roomId: room.id })
    ).toEqual({
      ok: true,
      room,
    });
    expect(room.spectators).toEqual([{ id: eve!.id, name: 'Eve' }]);

    expect(
      (await eve!.request(EVENTS.ROOM_LEAVE, { roomId: room.id })).ok
    ).toBe(true);
    expect(room.spectators).toEqual([]);
    expect(room.players).toHaveLength(2);
  });

  it('reports each reason for refusing', async () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const room = await server.createRoom(GameId.farm, [anna, ben]);
    const eve = server.connect('Eve');
    const spectate = async (client: typeof eve, roomId = room.id) =>
      (await client.request(EVENTS.ROOM_SPECTATE, { roomId })).error;

    expect(await spectate(eve, 'gone')).toBe(ERROR.ROOM_NOT_FOUND);
    expect(await spectate(eve)).toBe(ERROR.GAME_NOT_RUNNING);
    room.state = ROOM_STATES.RUNNING;
    expect(await spectate(server.connect(''))).toBe(ERROR.NO_USERNAME);
    expect(await spectate(ben)).toBe(ERROR.ALREADY_IN_ROOM);
    room.blacklist.push(eve.userId);
    expect(await spectate(eve)).toBe(ERROR.PLAYER_KICKED);
  });
});

describe('leaving a room', () => {
  it('passes ownership to the next player', async () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const room = await server.createRoom(GameId.farm, [anna, ben]);

    expect(
      (await anna.request(EVENTS.ROOM_LEAVE, { roomId: room.id })).ok
    ).toBe(true);

    expect(room.ownerId).toBe(ben.id);
    expect(server.members(room.id)).toEqual([ben.id]);
    expect(server.sent(EVENTS.NOTIFICATION, room.id).at(-1)).toEqual({
      type: NOTIFICATION_TYPES.PLAYER_LEFT,
      data: 'Anna',
    });
  });

  it('deletes the room with its last player', async () => {
    const anna = server.connect('Anna');
    const room = await server.createRoom(GameId.farm, [anna]);

    await anna.request(EVENTS.ROOM_LEAVE, { roomId: room.id });

    expect(getRoomById(room.id)).toBeNull();
    expect(lastRoomsList()).toEqual([]);
  });

  it.each([GameId.farm, GameId.arena])(
    'gives the %s match to the last player left',
    async game => {
      const anna = server.connect('Anna');
      const ben = server.connect('Ben');
      const room = await server.startGame(game, [anna, ben]);

      await anna.request(EVENTS.ROOM_LEAVE, { roomId: room.id });

      expect(room).toMatchObject({
        state: ROOM_STATES.FINISHED,
        winner: ben.id,
      });
      expect(server.sent(EVENTS.NOTIFICATION, room.id)).toContainEqual({
        type: NOTIFICATION_TYPES.GAME_FINISHED,
        data: 'Ben',
      });
    }
  );

  it('rejects outsiders and unknown rooms', async () => {
    const room = await server.createRoom(GameId.farm, [server.connect('Anna')]);
    const eve = server.connect('Eve');

    expect(
      (await eve.request(EVENTS.ROOM_LEAVE, { roomId: room.id })).error
    ).toBe(ERROR.PLAYER_NOT_FOUND);
    expect(
      (await eve.request(EVENTS.ROOM_LEAVE, { roomId: 'gone' })).error
    ).toBe(ERROR.ROOM_NOT_FOUND);
  });
});

describe('kicking a player', () => {
  it('keeps the account out, even on a new connection', async () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const room = await server.createRoom(GameId.farm, [anna, ben]);

    expect(
      (
        await anna.request(EVENTS.ROOM_KICK, {
          roomId: room.id,
          playerId: ben.id,
        })
      ).ok
    ).toBe(true);

    expect(room.players).toHaveLength(1);
    expect(server.sent(EVENTS.NOTIFICATION, room.id).at(-1)).toEqual({
      type: NOTIFICATION_TYPES.PLAYER_KICKED,
      data: 'Ben',
    });
    const again = server.connect('Benjamin', ben.userId);
    expect(
      (await again.request(EVENTS.ROOM_JOIN, { roomId: room.id })).error
    ).toBe(ERROR.PLAYER_KICKED);
  });

  it('is limited to the owner and other players', async () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const { id: roomId } = await server.createRoom(GameId.farm, [anna, ben]);
    const kick = async (client: typeof anna, playerId: string, id = roomId) =>
      (await client.request(EVENTS.ROOM_KICK, { roomId: id, playerId })).error;

    expect(await kick(anna, ben.id, 'gone')).toBe(ERROR.ROOM_NOT_FOUND);
    expect(await kick(ben, anna.id)).toBe(ERROR.NOT_OWNER);
    expect(await kick(anna, anna.id)).toBe(ERROR.CANNOT_KICK);
    expect(await kick(anna, 'stranger')).toBe(ERROR.PLAYER_NOT_FOUND);
  });
});

describe('closing a room', () => {
  it('removes everyone', async () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const { id: roomId } = await server.createRoom(GameId.farm, [anna, ben]);

    expect((await anna.request(EVENTS.ROOM_CLOSE, { roomId })).ok).toBe(true);

    expect(getRoomById(roomId)).toBeNull();
    expect(server.members(roomId)).toEqual([]);
    expect(server.sent(EVENTS.ROOM_CLOSED, roomId)).toHaveLength(1);
  });

  it('is limited to the owner and games that are not running', async () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const { id: roomId } = await server.startGame(GameId.farm, [anna, ben]);

    expect(
      (await anna.request(EVENTS.ROOM_CLOSE, { roomId: 'gone' })).error
    ).toBe(ERROR.ROOM_NOT_FOUND);
    expect((await ben.request(EVENTS.ROOM_CLOSE, { roomId })).error).toBe(
      ERROR.NOT_OWNER
    );
    expect((await anna.request(EVENTS.ROOM_CLOSE, { roomId })).error).toBe(
      ERROR.GAME_IN_PROGRESS
    );
  });
});

describe('a disabled game', () => {
  it('refuses new rooms, players, starts and rematch votes', async () => {
    const [anna, ben, eve] = ['Anna', 'Ben', 'Eve'].map(name =>
      server.connect(name)
    );
    const idle = await server.createRoom(GameId.farm, [anna!]);
    const running = await server.startGame(GameId.arena, [ben!, eve!]);
    setGameEnabled(GameId.farm, false);
    setGameEnabled(GameId.arena, false);
    const unavailable = { ok: false, error: ERROR.GAME_UNAVAILABLE };

    expect(
      await server
        .connect('Zoe')
        .request(EVENTS.ROOM_CREATE, { game: GameId.farm, name: 'Barn' })
    ).toEqual(unavailable);
    expect(
      await server.connect('Zoe').request(EVENTS.ROOM_JOIN, { roomId: idle.id })
    ).toEqual(unavailable);
    expect(await anna!.request(EVENTS.GAME_START, { roomId: idle.id })).toEqual(
      unavailable
    );
    expect(
      await ben!.request(EVENTS.GAME_REMATCH, { roomId: running.id })
    ).toEqual(unavailable);
    expect(running.state).toBe(ROOM_STATES.RUNNING);
  });

  it('is assumed when availability cannot be read', async () => {
    vi.spyOn(prisma.game, 'findUnique').mockRejectedValue(new Error('down'));

    expect(
      await server
        .connect('Anna')
        .request(EVENTS.ROOM_CREATE, { game: GameId.farm, name: 'Barn' })
    ).toEqual({ ok: false, error: ERROR.GAME_UNAVAILABLE });
    expect(listRooms()).toEqual([]);
  });
});

describe('rejoining', () => {
  it('returns the current room or an error', async () => {
    const anna = server.connect('Anna');

    expect((await anna.request(EVENTS.ROOM_REJOIN, null)).error).toBe(
      ERROR.ROOM_NOT_FOUND
    );
    const room = await server.createRoom(GameId.farm, [anna]);
    expect(await anna.request(EVENTS.ROOM_REJOIN, null)).toEqual({
      ok: true,
      room,
    });
  });
});

// Known bug: payloads are not validated, so a bad client throws in the handler.
it.fails('answers a request without a payload', async () => {
  const anna = server.connect('Anna');

  expect((await anna.request(EVENTS.ROOM_JOIN, null)).ok).toBe(false);
});
