import { ERROR, EVENTS, GameId } from '@game/shared/constants';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clearRooms, createTestServer } from '../test/harness.js';

let server: ReturnType<typeof createTestServer>;

beforeEach(() => {
  server = createTestServer();
});
afterEach(clearRooms);

describe('game actions', () => {
  it('reach the game of the room', async () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const room = await server.startGame(GameId.farm, [anna, ben]);

    expect(
      (
        await anna.request(EVENTS.GAME_ACTION, {
          roomId: room.id,
          action: { type: 'SEND_EMOTE', emoteId: 'fire' },
        })
      ).ok
    ).toBe(true);
    expect(server.sent(EVENTS.GAME_EFFECT, room.id)).toHaveLength(1);
  });

  it('report errors in the reply and as an event', async () => {
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const eve = server.connect('Eve');
    const room = await server.startGame(GameId.farm, [anna, ben]);
    const waiting =
      (room as unknown as { order: string[] }).order[1] === anna.id
        ? anna
        : ben;
    const action = { type: 'ROLL_DICE' };

    for (const [client, roomId, code] of [
      [waiting, room.id, ERROR.NOT_YOUR_TURN],
      [eve, room.id, ERROR.PLAYER_NOT_FOUND],
      [eve, 'gone', ERROR.ROOM_NOT_FOUND],
    ] as const) {
      expect(
        (await client.request(EVENTS.GAME_ACTION, { roomId, action })).error
      ).toBe(code);
      expect(client.socket.emitted.at(-1)).toEqual({
        event: EVENTS.GAME_ERROR,
        payload: { code },
      });
    }
  });

  it('send each arena player only what they may see', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    const anna = server.connect('Anna');
    const ben = server.connect('Ben');
    const room = await server.startGame(GameId.arena, [anna, ben]);
    const skills = [
      'bleed_strike',
      'viper_strike',
      'knockback',
      'heal',
      'strong',
      'plating',
    ];

    expect(
      (
        await anna.request(EVENTS.GAME_ACTION, {
          roomId: room.id,
          action: { type: 'PLAYER_UPDATE', ready: true, skills },
        })
      ).ok
    ).toBe(true);

    const seenBy = (id: string) =>
      server.sent(EVENTS.GAME_STATE_UPDATE, id).at(-1) as {
        state: { players: { id: string; loadout: string[] }[] };
      };
    const loadout = (viewer: string) =>
      seenBy(viewer).state.players.find(({ id }) => id === anna.id)!.loadout;
    expect(loadout(anna.id)).toEqual(skills);
    expect(loadout(ben.id)).toEqual([]);
  });
});
