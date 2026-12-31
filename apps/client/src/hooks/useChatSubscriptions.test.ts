import { useRoomsStore } from '@game/client-core/store';
import { EVENTS } from '@game/shared/constants';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';

import { fakeSocket } from '../../../../test/fake-socket.js';
import { useChatStore } from '../store/index.js';
import { enterRoom, resetApp } from '../test/harness.js';

import { useChatSubscriptions } from './index.js';

beforeEach(resetApp);

const acknowledge = (event: string, response: object) =>
  act(() => fakeSocket.acknowledge(event, response));

it('follows the current room', () => {
  const message = { id: 'a', authorId: 'ben', authorName: 'Ben', text: 'hi' };
  enterRoom();
  renderHook(() => useChatSubscriptions());
  acknowledge(EVENTS.CHAT_HISTORY, { ok: true, messages: [message] });
  expect(useChatStore.getState().messages).toEqual([message]);

  act(() => {
    for (const authorId of ['ben', 'me']) {
      fakeSocket.receive(EVENTS.CHAT_MESSAGE, {
        roomId: 'room',
        message: { ...message, id: authorId, authorId },
      });
    }
  });
  expect(useChatStore.getState().unread).toBe(1);

  act(() => fakeSocket.receive(EVENTS.CONNECT));
  expect(fakeSocket.sent(EVENTS.CHAT_HISTORY)).toHaveLength(2);

  act(() => useRoomsStore.setState({ currentRoom: null }));
  expect(useChatStore.getState()).toMatchObject({
    roomId: null,
    messages: [],
  });
});
