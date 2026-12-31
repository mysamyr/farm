import { useRoomsStore } from '@game/client-core/store';
import { EVENTS } from '@game/shared/constants';
import { act, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { fakeSocket } from '../../../../../../test/fake-socket.js';
import {
  createFarmPlayer,
  createFarmRoom,
} from '../../../../../../test/farm-fixtures.js';
import { ANIMALS, GAME_RULES, type Room } from '../../../../shared/index.js';

import EmoteFloatingContainer from './EmoteFloatingContainer.js';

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
  return render(<EmoteFloatingContainer />);
}

it('floats a received emote and then removes it', () => {
  vi.useFakeTimers();
  renderSection();
  const emotes = () => screen.queryAllByText('🔥');

  act(() =>
    fakeSocket.receive(EVENTS.GAME_EFFECT, {
      type: 'emote_sent',
      payload: { emoteId: 'fire' },
    })
  );
  expect(emotes()).toHaveLength(1);
  act(() => void vi.advanceTimersByTime(2500));
  expect(emotes()).toHaveLength(0);
});
