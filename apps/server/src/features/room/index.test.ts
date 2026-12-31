import { GAME_RULES } from '@game/game-arena/shared';
import {
  ERROR,
  EVENTS,
  GameId,
  NOTIFICATION_TYPES,
  ROOM_STATES,
} from '@game/shared/constants';
import type { BaseRoom } from '@game/shared/types';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { gameRegistry } from '../../games/index.js';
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

  it('makes the creator its owner and first player', () => {
    const anna = server.connect('Anna');

    expect(anna.request(EVENTS.ROOM_CREATE, payload)).toEqual({ ok: true });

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
  ])('rejects %s', (_name, player, override, error) => {
    const client = server.connect(player);

    expect(
      client.request(EVENTS.ROOM_CREATE, { ...payload, ...override })
    ).toEqual({ ok: false, error });
    expect(listRooms()).toEqual([]);
  });

  it('requires a unique name within a game', () => {
    server.connect('Anna').request(EVENTS.ROOM_CREATE, payload);
    const ben = server.connect('Ben');

    expect(ben.request(EVENTS.ROOM_CREATE, payload).error).toBe(
      ERROR.ROOM_NAME_TAKEN
    );
    expect(
      ben.request(EVENTS.ROOM_CREATE, { ...payload, game: GameId.arena }).ok
    ).toBe(true);
  });

  it('allows one room at a time', () => {
    const anna = server.connect('Anna');
    anna.request(EVENTS.ROOM_CREATE, payload);

    expect(
      anna.request(EVENTS.ROOM_CREATE, { ...payload, name: 'Other' }).error
    ).toBe(ERROR.ALREADY_IN_ROOM);
  });

  it('never sends the password to clients', () => {
    const anna = server.connect('Anna');
    anna.request(EVENTS.ROOM_CREATE, { ...payload, password: 'hunter22' });

    expect(lastRoomsList()[0]).toMatchObject({ isProtected: true });
    expect(JSON.stringify(server.sent(EVENTS.ROOMS_LIST))).not.toContain(
      'hunter22'
    );
    expect(
      JSON.stringify(anna.request(EVENTS.ROOM_REJOIN, null))
    ).not.toContain('hunter22');
  });
});

describe('updating a room', () => {
  it('changes the name and merges the rules', () => {
    const anna = server.connect('Anna');
    const room = server.createRoom(GameId.arena, [anna]);

    expect(
      anna.request(EVENTS.ROOM_UPDATE, {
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

  it('is limited to the owner, valid values and idle rooms', () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const room = server.createRoom(GameId.arena, [anna, ben]);
    const update = { roomId: room.id, name: 'Pit' };

    expect(ben.request(EVENTS.ROOM_UPDATE, update).error).toBe(ERROR.NOT_OWNER);
    expect(
      anna.request(EVENTS.ROOM_UPDATE, { ...update, name: 'x' }).error
    ).toBe(ERROR.INVALID_ROOM_NAME);
    expect(
      anna.request(EVENTS.ROOM_UPDATE, { ...update, roomId: 'gone' }).error
    ).toBe(ERROR.ROOM_NOT_FOUND);
    for (const count of [-1, 1.5, 99, '2']) {
      expect(
        anna.request(EVENTS.ROOM_UPDATE, {
          roomId: room.id,
          rules: { [GAME_RULES.PASSIVE_SKILL_COUNT]: count },
        }).ok
      ).toBe(false);
    }

    room.state = ROOM_STATES.RUNNING;
    expect(anna.request(EVENTS.ROOM_UPDATE, update).error).toBe(
      ERROR.GAME_IN_PROGRESS
    );
  });
});

describe('joining a room', () => {
  it('adds the player and tells the room', () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const room = server.createRoom(GameId.farm, [anna]);

    expect(ben.request(EVENTS.ROOM_JOIN, { roomId: room.id }).ok).toBe(true);

    expect(room.players.map(({ name }) => name)).toEqual(['Anna', 'Ben']);
    expect(server.sent(EVENTS.NOTIFICATION, room.id)).toEqual([
      { type: NOTIFICATION_TYPES.PLAYER_JOINED, data: 'Ben' },
    ]);
  });

  it('asks for the password of a protected room', () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    anna.request(EVENTS.ROOM_CREATE, {
      game: GameId.farm,
      name: 'Secret',
      password: 'hunter22',
    });
    const roomId = listRooms()[0]!.id;

    for (const password of [undefined, 'wrong']) {
      expect(ben.request(EVENTS.ROOM_JOIN, { roomId, password }).error).toBe(
        ERROR.WRONG_ROOM_PASSWORD
      );
    }
    expect(
      ben.request(EVENTS.ROOM_JOIN, { roomId, password: 'hunter22' }).ok
    ).toBe(true);
  });

  it('reports each reason for refusing', () => {
    const anna = server.connect('Anna');
    const room = server.createRoom(GameId.farm, [anna]);
    const join = (name: string, roomId = room.id) =>
      server.connect(name).request(EVENTS.ROOM_JOIN, { roomId }).error;

    expect(join('Ben', 'gone')).toBe(ERROR.ROOM_NOT_FOUND);
    expect(join('')).toBe(ERROR.NO_USERNAME);
    expect(join('Anna')).toBe(ERROR.NAME_TAKEN);
    expect(anna.request(EVENTS.ROOM_JOIN, { roomId: room.id }).error).toBe(
      ERROR.ALREADY_IN_ROOM
    );

    const { maxPlayers } = gameRegistry.getConfig(GameId.farm);
    for (let i = room.players.length; i < maxPlayers; i++) join(`Guest ${i}`);
    expect(join('Late')).toBe(ERROR.ROOM_FULL);

    room.state = ROOM_STATES.RUNNING;
    expect(join('Later')).toBe(ERROR.GAME_IN_PROGRESS);
  });
});

describe('spectating', () => {
  it('lets a visitor watch and leave a running game', () => {
    const [anna, ben, eve] = ['Anna', 'Ben', 'Eve'].map(name =>
      server.connect(name)
    );
    const room = server.startGame(GameId.farm, [anna!, ben!]);

    expect(eve!.request(EVENTS.ROOM_SPECTATE, { roomId: room.id })).toEqual({
      ok: true,
      room,
    });
    expect(room.spectators).toEqual([{ id: eve!.id, name: 'Eve' }]);

    expect(eve!.request(EVENTS.ROOM_LEAVE, { roomId: room.id }).ok).toBe(true);
    expect(room.spectators).toEqual([]);
    expect(room.players).toHaveLength(2);
  });

  it('reports each reason for refusing', () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const room = server.createRoom(GameId.farm, [anna, ben]);
    const eve = server.connect('Eve');
    const spectate = (client: typeof eve, roomId = room.id) =>
      client.request(EVENTS.ROOM_SPECTATE, { roomId }).error;

    expect(spectate(eve, 'gone')).toBe(ERROR.ROOM_NOT_FOUND);
    expect(spectate(eve)).toBe(ERROR.GAME_NOT_RUNNING);
    room.state = ROOM_STATES.RUNNING;
    expect(spectate(server.connect(''))).toBe(ERROR.NO_USERNAME);
    expect(spectate(ben)).toBe(ERROR.ALREADY_IN_ROOM);
    room.blacklist.push(eve.userId);
    expect(spectate(eve)).toBe(ERROR.PLAYER_KICKED);
  });
});

describe('leaving a room', () => {
  it('passes ownership to the next player', () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const room = server.createRoom(GameId.farm, [anna, ben]);

    expect(anna.request(EVENTS.ROOM_LEAVE, { roomId: room.id }).ok).toBe(true);

    expect(room.ownerId).toBe(ben.id);
    expect(server.members(room.id)).toEqual([ben.id]);
    expect(server.sent(EVENTS.NOTIFICATION, room.id).at(-1)).toEqual({
      type: NOTIFICATION_TYPES.PLAYER_LEFT,
      data: 'Anna',
    });
  });

  it('deletes the room with its last player', () => {
    const anna = server.connect('Anna');
    const room = server.createRoom(GameId.farm, [anna]);

    anna.request(EVENTS.ROOM_LEAVE, { roomId: room.id });

    expect(getRoomById(room.id)).toBeNull();
    expect(lastRoomsList()).toEqual([]);
  });

  it.each([GameId.farm, GameId.arena])(
    'gives the %s match to the last player left',
    game => {
      const anna = server.connect('Anna');
      const ben = server.connect('Ben');
      const room = server.startGame(game, [anna, ben]);

      anna.request(EVENTS.ROOM_LEAVE, { roomId: room.id });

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

  it('rejects outsiders and unknown rooms', () => {
    const room = server.createRoom(GameId.farm, [server.connect('Anna')]);
    const eve = server.connect('Eve');

    expect(eve.request(EVENTS.ROOM_LEAVE, { roomId: room.id }).error).toBe(
      ERROR.PLAYER_NOT_FOUND
    );
    expect(eve.request(EVENTS.ROOM_LEAVE, { roomId: 'gone' }).error).toBe(
      ERROR.ROOM_NOT_FOUND
    );
  });
});

describe('kicking a player', () => {
  it('keeps the account out, even on a new connection', () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const room = server.createRoom(GameId.farm, [anna, ben]);

    expect(
      anna.request(EVENTS.ROOM_KICK, { roomId: room.id, playerId: ben.id }).ok
    ).toBe(true);

    expect(room.players).toHaveLength(1);
    expect(server.sent(EVENTS.NOTIFICATION, room.id).at(-1)).toEqual({
      type: NOTIFICATION_TYPES.PLAYER_KICKED,
      data: 'Ben',
    });
    const again = server.connect('Benjamin', ben.userId);
    expect(again.request(EVENTS.ROOM_JOIN, { roomId: room.id }).error).toBe(
      ERROR.PLAYER_KICKED
    );
  });

  it('is limited to the owner and other players', () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const { id: roomId } = server.createRoom(GameId.farm, [anna, ben]);
    const kick = (client: typeof anna, playerId: string, id = roomId) =>
      client.request(EVENTS.ROOM_KICK, { roomId: id, playerId }).error;

    expect(kick(anna, ben.id, 'gone')).toBe(ERROR.ROOM_NOT_FOUND);
    expect(kick(ben, anna.id)).toBe(ERROR.NOT_OWNER);
    expect(kick(anna, anna.id)).toBe(ERROR.CANNOT_KICK);
    expect(kick(anna, 'stranger')).toBe(ERROR.PLAYER_NOT_FOUND);
  });
});

describe('closing a room', () => {
  it('removes everyone', () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const { id: roomId } = server.createRoom(GameId.farm, [anna, ben]);

    expect(anna.request(EVENTS.ROOM_CLOSE, { roomId }).ok).toBe(true);

    expect(getRoomById(roomId)).toBeNull();
    expect(server.members(roomId)).toEqual([]);
    expect(server.sent(EVENTS.ROOM_CLOSED, roomId)).toHaveLength(1);
  });

  it('is limited to the owner and games that are not running', () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const { id: roomId } = server.startGame(GameId.farm, [anna, ben]);

    expect(anna.request(EVENTS.ROOM_CLOSE, { roomId: 'gone' }).error).toBe(
      ERROR.ROOM_NOT_FOUND
    );
    expect(ben.request(EVENTS.ROOM_CLOSE, { roomId }).error).toBe(
      ERROR.NOT_OWNER
    );
    expect(anna.request(EVENTS.ROOM_CLOSE, { roomId }).error).toBe(
      ERROR.GAME_IN_PROGRESS
    );
  });
});

describe('rejoining', () => {
  it('returns the current room or an error', () => {
    const anna = server.connect('Anna');

    expect(anna.request(EVENTS.ROOM_REJOIN, null).error).toBe(
      ERROR.ROOM_NOT_FOUND
    );
    const room = server.createRoom(GameId.farm, [anna]);
    expect(anna.request(EVENTS.ROOM_REJOIN, null)).toEqual({ ok: true, room });
  });
});

// Known bug: payloads are not validated, so a bad client throws in the handler.
it.fails('answers a request without a payload', () => {
  const anna = server.connect('Anna');

  expect(anna.request(EVENTS.ROOM_JOIN, null).ok).toBe(false);
});
