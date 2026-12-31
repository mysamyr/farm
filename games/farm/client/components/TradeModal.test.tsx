import { LanguageCode } from '@game/client-core/constants';
import { useRoomsStore } from '@game/client-core/store';
import { EVENTS } from '@game/shared/constants';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';

import { fakeSocket } from '../../../../test/fake-socket.js';
import {
  createFarmPlayer,
  createFarmRoom,
} from '../../../../test/farm-fixtures.js';
import { ANIMALS, GAME_RULES, type Room } from '../../shared/index.js';
import { getFarmTranslations } from '../i18n/index.js';

import TradeModal from './TradeModal.js';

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

beforeEach(() => {
  room.trade = { initiatorId: 'me', targetId: 'ben', locked: {}, offers: {} };
  useRoomsStore.setState({ currentRoom: room });
  render(<TradeModal />);
});

it('changes the offer within what you own', () => {
  const [addDuck, addGoat] = screen.getAllByRole('button', { name: '+' });
  const [removeDuck] = screen.getAllByRole('button', { name: '−' });

  expect(addGoat).toHaveProperty('disabled', true);
  expect(removeDuck).toHaveProperty('disabled', true);
  fireEvent.click(addDuck!);
  fireEvent.click(addDuck!);
  expect(lastAction()).toEqual({
    type: 'TRADE_UPDATE',
    offer: { [ANIMALS.DUCK]: 2 },
  });
  fireEvent.click(removeDuck!);
  expect(lastAction()).toEqual({
    type: 'TRADE_UPDATE',
    offer: { [ANIMALS.DUCK]: 1 },
  });
});

it('locks, then confirms once both sides are locked', () => {
  expect(screen.queryByRole('button', { name: t.trade.confirm })).toBeNull();
  fireEvent.click(button(t.trade.lock));
  expect(lastAction()).toEqual({ type: 'TRADE_LOCK' });

  const lock = (locked: Record<string, boolean>) =>
    act(() =>
      useRoomsStore.setState({
        currentRoom: { ...room, trade: { ...room.trade!, locked } } as Room,
      })
    );
  lock({ me: true });
  expect(screen.getByText(t.trade.waitingForOpponent)).toBeTruthy();
  lock({ ben: true });
  expect(screen.getByText(t.trade.opponentLocked)).toBeTruthy();
  lock({ me: true, ben: true });
  fireEvent.click(button(t.trade.confirm));
  expect(lastAction()).toEqual({ type: 'TRADE_CONFIRM' });
});
