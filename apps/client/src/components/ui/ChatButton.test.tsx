import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';

import { useChatStore } from '../../store/index.js';
import { enterRoom, resetApp, t } from '../../test/harness.js';

import { ChatButton } from './ChatButton.js';
beforeEach(resetApp);

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));

beforeEach(() => {
  enterRoom();
  useChatStore.getState().reset('room');
});

it('opens from the button, which shows unread messages', () => {
  useChatStore.setState({ unread: 100 });
  render(<ChatButton />);
  expect(screen.getByText('99+')).toBeTruthy();

  click(t.chat.open(100));

  expect(useChatStore.getState()).toMatchObject({ isOpen: true, unread: 0 });
});
