import { ERROR, EVENTS } from '@game/shared/constants';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { fakeSocket } from '../../../../test/fake-socket.js';
import { useChatStore } from '../store/index.js';
import { resetApp, snackbar, t } from '../test/harness.js';

import { isValidChatInput, useChat } from './index.js';

beforeEach(resetApp);

const acknowledge = (event: string, response: object) =>
  act(() => fakeSocket.acknowledge(event, response));
it('validates the trimmed text', () => {
  expect(isValidChatInput('  ')).toBe(false);
  expect(isValidChatInput('🐷'.repeat(200))).toBe(true);
  expect(isValidChatInput('a'.repeat(201))).toBe(false);
});

it('sends messages and reports failures', () => {
  useChatStore.getState().reset('room');
  const onResult = vi.fn();
  const { result } = renderHook(() => useChat());

  result.current.sendMessage(' ', onResult);
  expect(onResult).toHaveBeenLastCalledWith(false);
  expect(fakeSocket.emit).not.toHaveBeenCalled();

  result.current.sendMessage(' hi ', onResult);
  expect(fakeSocket.sent(EVENTS.CHAT_SEND)).toEqual([
    { roomId: 'room', text: 'hi' },
  ]);
  acknowledge(EVENTS.CHAT_SEND, { ok: false, error: ERROR.CANNOT_START });
  expect(onResult).toHaveBeenLastCalledWith(false);
  expect(snackbar()).toBe(t.errors[ERROR.CANNOT_START]);
});
