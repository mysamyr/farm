import { EVENTS } from '@game/shared/constants';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';

import { fakeSocket } from '../../../../../test/fake-socket.js';
import { useChatStore } from '../../store/index.js';
import { BEN, enterRoom, ME, resetApp, t } from '../../test/harness.js';

import { ChatPanel } from './ChatPanel.js';
beforeEach(resetApp);

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const message = (id: string, authorId: string) => ({
  id,
  authorId,
  authorName: 'Ben',
  text: `text ${id}`,
});

beforeEach(() => {
  enterRoom();
  useChatStore.getState().reset('room');
});

function openPanel(): HTMLInputElement | null {
  act(() => useChatStore.getState().setOpen(true));
  render(<ChatPanel />);
  return screen.queryByLabelText(t.chat.placeholder);
}

it('names each author once per group', () => {
  useChatStore.setState({
    messages: [message('1', 'ben'), message('2', 'ben'), message('3', 'me')],
  });
  openPanel();

  expect(screen.getAllByText('Ben')).toHaveLength(1);
  expect(screen.getByText(t.you)).toBeTruthy();
});

it('clears the draft only once it is sent', () => {
  const input = openPanel()!;
  expect(screen.getByText(t.chat.empty)).toBeTruthy();
  expect(button(t.chat.send)).toHaveProperty('disabled', true);

  fireEvent.change(input, { target: { value: 'hello' } });
  click(t.chat.send);
  expect(button(t.chat.send)).toHaveProperty('disabled', true);
  act(() => fakeSocket.acknowledge(EVENTS.CHAT_SEND, { ok: false }));
  expect(input.value).toBe('hello');

  click(t.chat.send);
  act(() => fakeSocket.acknowledge(EVENTS.CHAT_SEND, { ok: true }));
  expect(input.value).toBe('');
});

it('counts characters near the limit', () => {
  const input = openPanel()!;
  fireEvent.change(input, { target: { value: 'a'.repeat(170) } });
  expect(screen.queryByText('30')).toBeNull();
  fireEvent.change(input, { target: { value: 'a'.repeat(201) } });
  expect(screen.getByText('-1')).toBeTruthy();
  expect(button(t.chat.send)).toHaveProperty('disabled', true);
});

it('is read-only for spectators', () => {
  enterRoom({ players: [BEN], spectators: [ME] });
  expect(openPanel()).toBeNull();
  expect(screen.getByText(t.chat.readOnly)).toBeTruthy();
});
