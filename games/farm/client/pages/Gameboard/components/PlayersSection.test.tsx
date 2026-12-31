import { LanguageCode } from '@game/client-core/constants';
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
import { getFarmTranslations } from '../../../i18n/index.js';

import PlayersSection from './PlayersSection.js';

const { game: t } = getFarmTranslations(LanguageCode.EN);

const button = (name: string) => screen.getByRole('button', { name });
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
  return render(<PlayersSection room={room} isSpectator={false} />);
}

it('starts a trade with another player', () => {
  renderSection();

  fireEvent.click(button(t.trade.buttonLabel));

  expect(lastAction()).toEqual({
    type: 'TRADE_START',
    targetPlayerId: 'ben',
  });
});

it('collapses a player', () => {
  const { container } = renderSection();
  const grids = () => container.querySelectorAll('[class*="animalGrid"]');

  expect(grids()).toHaveLength(2);
  fireEvent.click(screen.getAllByRole('button', { name: '▲' })[0]!);
  expect(grids()).toHaveLength(1);
});
