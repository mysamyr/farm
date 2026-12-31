import { ERROR, EVENTS, GameId } from '@game/shared/constants';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clearRooms, createTestServer } from '../../test/harness.js';

describe('chat events', () => {
  let server: ReturnType<typeof createTestServer>;

  beforeEach(() => {
    vi.useFakeTimers();
    server = createTestServer();
  });
  afterEach(() => {
    clearRooms();
    vi.useRealTimers();
  });

  it('delivers a message to the room and its history', async () => {
    const anna = server.connect('Anna');
    const { id: roomId } = await server.createRoom(GameId.farm, [anna]);

    expect(
      (await anna.request(EVENTS.CHAT_SEND, { roomId, text: ' hi ' })).ok
    ).toBe(true);

    const message = {
      id: expect.any(String) as string,
      authorId: anna.id,
      authorName: 'Anna',
      text: 'hi',
    };
    expect(server.sent(EVENTS.CHAT_MESSAGE, roomId)).toEqual([
      { roomId, message },
    ]);
    expect(await anna.request(EVENTS.CHAT_HISTORY, { roomId })).toEqual({
      ok: true,
      messages: [message],
    });
  });

  it('is read-only for spectators and closed to outsiders', async () => {
    const [anna, ben, eve] = ['Anna', 'Ben', 'Eve'].map(name =>
      server.connect(name)
    );
    const { id: roomId } = await server.startGame(GameId.farm, [anna!, ben!]);
    const send = async () =>
      (await eve!.request(EVENTS.CHAT_SEND, { roomId, text: 'hi' })).error;
    const history = () => eve!.request(EVENTS.CHAT_HISTORY, { roomId });

    expect(await send()).toBe(ERROR.PLAYER_NOT_FOUND);
    expect((await history()).error).toBe(ERROR.PLAYER_NOT_FOUND);
    await eve!.request(EVENTS.ROOM_SPECTATE, { roomId });
    expect(await send()).toBe(ERROR.CHAT_READ_ONLY);
    expect((await history()).ok).toBe(true);
  });

  it('rejects bad messages, floods and unknown rooms', async () => {
    const anna = server.connect('Anna');
    const { id: roomId } = await server.createRoom(GameId.farm, [anna]);
    const send = async (text: string) =>
      (await anna.request(EVENTS.CHAT_SEND, { roomId, text })).error;

    expect(await send(' ')).toBe(ERROR.INVALID_CHAT_MESSAGE);
    for (let i = 0; i < 5; i++) expect(await send('hi')).toBeUndefined();
    expect(await send('hi')).toBe(ERROR.THROTTLED);
    for (const event of [EVENTS.CHAT_SEND, EVENTS.CHAT_HISTORY]) {
      expect((await anna.request(event, null)).error).toBe(
        ERROR.ROOM_NOT_FOUND
      );
    }
  });
});
