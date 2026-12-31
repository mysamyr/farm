import { LanguageCode } from '@game/client-core/constants';
import {
  useLanguageStore,
  useRoomsStore,
  useSnackbarStore,
} from '@game/client-core/store';
import { ERROR, EVENTS } from '@game/shared/constants';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';

import { fakeSocket } from '../../../../../../test/fake-socket.js';
import {
  createFarmPlayer,
  createFarmRoom,
} from '../../../../../../test/farm-fixtures.js';
import { ANIMALS, GAME_RULES, type Room } from '../../../../shared/index.js';
import { getFarmTranslations } from '../../../i18n/index.js';

import DiceSection from './DiceSection.js';

const { game: t } = getFarmTranslations(LanguageCode.EN);
const { errors } = useLanguageStore.getState().translation;

const button = (name: string) => screen.getByRole('button', { name });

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
  return render(<DiceSection room={room} isYourTurn isSpectator={false} />);
}

it('rolls the dice and shows why a roll failed', () => {
  renderSection();

  fireEvent.click(button(t.gameButton.throwDice));
  expect(fakeSocket.sent(EVENTS.GAME_ACTION)).toEqual([
    { roomId: 'room', action: { type: 'ROLL_DICE' } },
  ]);

  act(() =>
    fakeSocket.acknowledge(EVENTS.GAME_ACTION, {
      ok: false,
      error: ERROR.NOT_YOUR_TURN,
    })
  );
  expect(useSnackbarStore.getState().message).toBe(errors[ERROR.NOT_YOUR_TURN]);
});
