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

  it('delivers a message to the room and its history', () => {
    const anna = server.connect('Anna');
    const { id: roomId } = server.createRoom(GameId.farm, [anna]);

    expect(anna.request(EVENTS.CHAT_SEND, { roomId, text: ' hi ' }).ok).toBe(
      true
    );

    const message = {
      id: expect.any(String) as string,
      authorId: anna.id,
      authorName: 'Anna',
      text: 'hi',
    };
    expect(server.sent(EVENTS.CHAT_MESSAGE, roomId)).toEqual([
      { roomId, message },
    ]);
    expect(anna.request(EVENTS.CHAT_HISTORY, { roomId })).toEqual({
      ok: true,
      messages: [message],
    });
  });

  it('is read-only for spectators and closed to outsiders', () => {
    const [anna, ben, eve] = ['Anna', 'Ben', 'Eve'].map(name =>
      server.connect(name)
    );
    const { id: roomId } = server.startGame(GameId.farm, [anna!, ben!]);
    const send = () =>
      eve!.request(EVENTS.CHAT_SEND, { roomId, text: 'hi' }).error;
    const history = () => eve!.request(EVENTS.CHAT_HISTORY, { roomId });

    expect(send()).toBe(ERROR.PLAYER_NOT_FOUND);
    expect(history().error).toBe(ERROR.PLAYER_NOT_FOUND);
    eve!.request(EVENTS.ROOM_SPECTATE, { roomId });
    expect(send()).toBe(ERROR.CHAT_READ_ONLY);
    expect(history().ok).toBe(true);
  });

  it('rejects bad messages, floods and unknown rooms', () => {
    const anna = server.connect('Anna');
    const { id: roomId } = server.createRoom(GameId.farm, [anna]);
    const send = (text: string) =>
      anna.request(EVENTS.CHAT_SEND, { roomId, text }).error;

    expect(send(' ')).toBe(ERROR.INVALID_CHAT_MESSAGE);
    for (let i = 0; i < 5; i++) expect(send('hi')).toBeUndefined();
    expect(send('hi')).toBe(ERROR.THROTTLED);
    for (const event of [EVENTS.CHAT_SEND, EVENTS.CHAT_HISTORY]) {
      expect(anna.request(event, null).error).toBe(ERROR.ROOM_NOT_FOUND);
    }
  });
});
