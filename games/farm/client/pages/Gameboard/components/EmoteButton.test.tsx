import { useRoomsStore } from '@game/client-core/store';
import { EVENTS } from '@game/shared/constants';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { fakeSocket } from '../../../../../../test/fake-socket.js';
import {
  createFarmPlayer,
  createFarmRoom,
} from '../../../../../../test/farm-fixtures.js';
import { ANIMALS, GAME_RULES, type Room } from '../../../../shared/index.js';

import EmoteButton from './EmoteButton.js';
const lastAction = () =>
  (fakeSocket.sent(EVENTS.GAME_ACTION).at(-1) as { action: object }).action;

let room: Room;

beforeEach(() => {
  room = createFarmRoom(
    [
      createFarmPlayer('me', { [ANIMALS.DUCK]: 6 }),
      createFarmPlayer('ben', { [ANIMALS.GOAT]: 1 }),
    ],
    { [GAME_RULES.ALLOW_PLAYER_TRADE]: true }
  );
});

function renderSection() {
  useRoomsStore.setState({ currentRoom: room });
  return render(<EmoteButton roomId={room.id} />);
}

it('pauses emotes for five seconds after sending one', () => {
  vi.useFakeTimers();
  renderSection();

  fireEvent.click(screen.getByTitle('Send an emote'));
  fireEvent.click(screen.getAllByRole('menuitem')[0]!);
  expect(lastAction()).toMatchObject({ type: 'SEND_EMOTE' });

  act(() => fakeSocket.acknowledge(EVENTS.GAME_ACTION, { ok: true }));
  expect(screen.getByTitle('Send an emote')).toHaveProperty('disabled', true);
  act(() => void vi.advanceTimersByTime(5000));
  expect(screen.getByTitle('Send an emote')).toHaveProperty('disabled', false);
});
