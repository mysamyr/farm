import { VALIDATION } from '@game/shared/constants';
import { describe, expect, it } from 'vitest';

import {
  clearChatThrottle,
  isChatThrottled,
  sanitizeChatText,
} from './chat.service.js';

describe('sanitizeChatText', () => {
  it('trims and keeps a single safe line', () => {
    expect(sanitizeChatText('  hi\nthere\u202e  ')).toBe('hi there');
  });

  it('counts characters, not code units', () => {
    const { MAX_LENGTH } = VALIDATION.CHAT_MESSAGE;

    expect(sanitizeChatText('🦆'.repeat(MAX_LENGTH))).not.toBeNull();
    expect(sanitizeChatText('🦆'.repeat(MAX_LENGTH + 1))).toBeNull();
  });

  it.each([undefined, 42, '', ' \n\t '])('rejects %j', value => {
    expect(sanitizeChatText(value)).toBeNull();
  });
});

it('allows five messages in any five seconds', () => {
  for (let i = 0; i < 5; i++) {
    expect(isChatThrottled('socket', i * 1000)).toBe(false);
  }
  expect(isChatThrottled('socket', 4999)).toBe(true);
  expect(isChatThrottled('other', 4999)).toBe(false);
  expect(isChatThrottled('socket', 5000)).toBe(false);
  expect(isChatThrottled('socket', 5001)).toBe(true);
  clearChatThrottle('socket');
  expect(isChatThrottled('socket', 5001)).toBe(false);
});
