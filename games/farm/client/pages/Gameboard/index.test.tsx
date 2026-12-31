import { LanguageCode } from '@game/client-core/constants';
import { useModalStore, useRoomsStore } from '@game/client-core/store';
import { EVENTS, ROOM_STATES } from '@game/shared/constants';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';

import { fakeSocket } from '../../../../../test/fake-socket.js';
import {
  createFarmPlayer,
  createFarmRoom,
} from '../../../../../test/farm-fixtures.js';
import { ANIMALS, GAME_RULES, type Room } from '../../../shared/index.js';
import TradeModal from '../../components/TradeModal.js';
import { getFarmTranslations } from '../../i18n/index.js';

import Gameboard from './index.js';

const { game: t } = getFarmTranslations(LanguageCode.EN);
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

function renderBoard() {
  useRoomsStore.setState({ currentRoom: room });
  return render(
    <MemoryRouter initialEntries={['/farm/play']}>
      <Routes>
        <Route path="/:gameId/play/*" element={<Gameboard />} />
      </Routes>
    </MemoryRouter>
  );
}

it('shows both players and the controls', () => {
  renderBoard();

  expect(screen.getByText('Player ben')).toBeTruthy();
  expect(isDisabled(t.gameButton.throwDice)).toBe(false);
  expect(isDisabled(EXCHANGE_DUCKS)).toBe(false);
});

it.each<[string, () => void]>([
  ['on another player’s turn', () => (room.turn = 1)],
  ['once the game is over', () => (room.state = ROOM_STATES.FINISHED)],
])('disables the controls %s', (_name, change) => {
  change();
  renderBoard();

  expect(isDisabled(t.gameButton.throwDice)).toBe(true);
  expect(isDisabled(EXCHANGE_DUCKS)).toBe(true);
});

it('hides every control from spectators', () => {
  fakeSocket.id = 'eve';
  room.spectators = [{ id: 'eve', name: 'Eve' }];
  renderBoard();

  expect(screen.getByText('Player me')).toBeTruthy();
  for (const name of [
    t.gameButton.throwDice,
    t.trade.buttonLabel,
    EXCHANGE_DUCKS,
  ]) {
    expect(screen.queryByRole('button', { name })).toBeNull();
  }
});

describe('trading', () => {
  beforeEach(() => {
    room.trade = { initiatorId: 'me', targetId: 'ben', locked: {}, offers: {} };
  });

  it('opens for the traders and cancels when they close it', () => {
    renderBoard();
    const { modal } = useModalStore.getState();
    expect(modal?.component).toBe(TradeModal);

    modal!.onClose?.('escape');
    expect(lastAction()).toEqual({ type: 'TRADE_CANCEL' });

    act(() =>
      useRoomsStore.setState({
        currentRoom: { ...room, trade: undefined } as Room,
      })
    );
    expect(useModalStore.getState().open).toBe(false);
  });

  it('stays closed for everyone else', () => {
    fakeSocket.id = 'cara';
    room.players.push(createFarmPlayer('cara'));
    renderBoard();

    expect(useModalStore.getState().open).toBe(false);
  });
});
