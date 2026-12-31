import { CHAT_HISTORY_LIMIT } from '@game/shared/constants';
import { expect, it } from 'vitest';

import { appendChatMessage, clearChat, getChatMessages } from './chat.store.js';

it('keeps only the latest messages of a room', () => {
  for (let i = 0; i <= CHAT_HISTORY_LIMIT; i++) {
    appendChatMessage('history', {
      id: String(i),
      authorId: 'a',
      authorName: 'Anna',
      text: 'hi',
    });
  }

  expect(getChatMessages('history')).toHaveLength(CHAT_HISTORY_LIMIT);
  expect(getChatMessages('history')[0]!.id).toBe('1');
  clearChat('history');
  expect(getChatMessages('history')).toEqual([]);
});
