import { useRoomsStore } from '@game/client-core/store';
import { EVENTS } from '@game/shared/constants';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';

import { fakeSocket } from '../../../../../../test/fake-socket.js';
import {
  createFarmPlayer,
  createFarmRoom,
} from '../../../../../../test/farm-fixtures.js';
import { ANIMALS, GAME_RULES, type Room } from '../../../../shared/index.js';

import ExchangeSection from './ExchangeSection.js';
const EXCHANGE_DUCKS = `6 ${ANIMALS.DUCK} to 1 ${ANIMALS.GOAT}`;

const button = (name: string) => screen.getByRole('button', { name });
const isDisabled = (name: string) =>
  (button(name) as HTMLButtonElement).disabled;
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
  return render(<ExchangeSection room={room} isYourTurn />);
}

it('offers only the exchanges you can afford', () => {
  renderSection();

  expect(isDisabled(`2 ${ANIMALS.GOAT} to 1 ${ANIMALS.PIG}`)).toBe(true);
  fireEvent.click(button(EXCHANGE_DUCKS));
  expect(lastAction()).toEqual({
    type: 'EXCHANGE',
    from: ANIMALS.DUCK,
    to: ANIMALS.GOAT,
  });
});

it('blocks a second exchange under the one exchange rule', () => {
  room.rules[GAME_RULES.ONE_EXCHANGE] = true;
  room.players[0]!.exchangedThisTurn = true;
  renderSection();

  expect(isDisabled(EXCHANGE_DUCKS)).toBe(true);
});
