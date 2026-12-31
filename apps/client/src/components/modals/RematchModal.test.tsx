import { useModalStore } from '@game/client-core/store';
import { EVENTS, ROOM_STATES } from '@game/shared/constants';
import { act, fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fakeSocket } from '../../../../../test/fake-socket.js';
import {
  BEN,
  currentRoom,
  enterRoom,
  ME,
  path,
  renderAt,
  resetApp,
  t,
} from '../../test/harness.js';

import { RematchModal } from './RematchModal.js';

beforeEach(() => {
  resetApp();
  useModalStore.getState().showModal({ component: () => null });
});
const button = (name: string) => screen.getByRole('button', { name });
const click = (name: string) => fireEvent.click(button(name));
const acknowledge = (event: string, response: object) =>
  act(() => fakeSocket.acknowledge(event, response));

describe('RematchModal', () => {
  const open = () => renderAt('/farm/play', <RematchModal />);
  const { postGame, inGame } = t;

  it('is hidden without a vote', () => {
    open();
    expect(screen.queryByRole('dialog')).toBeNull();
    act(() => void enterRoom({ state: ROOM_STATES.RUNNING }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('asks players to get ready before a game', () => {
    enterRoom({ vote: { readyPlayerIds: ['ben'] } });
    open();

    expect(screen.getByText(inGame.readyTitle)).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: postGame.minimize })
    ).toBeNull();
    click(postGame.ready);
    expect(fakeSocket.sent(EVENTS.GAME_REMATCH)).toHaveLength(1);
    click(postGame.decline);
    expect(fakeSocket.sent(EVENTS.GAME_REMATCH_DECLINE)).toHaveLength(1);
  });

  it('counts down a vote during a game and can be minimised', () => {
    vi.useFakeTimers({ now: 0 });
    enterRoom({
      state: ROOM_STATES.RUNNING,
      vote: { expiresAt: 20_000, readyPlayerIds: ['me'] },
    });
    open();

    expect(screen.getByText(postGame.seconds(20))).toBeTruthy();
    // You have already voted.
    expect(screen.queryByRole('button', { name: postGame.rematch })).toBeNull();
    expect(screen.queryByRole('button', { name: postGame.decline })).toBeNull();

    click(postGame.minimize);
    expect(button(inGame.voteTitle).textContent).toContain('1/2');
  });

  it('shows the winner and lets players leave after a game', () => {
    enterRoom({
      state: ROOM_STATES.FINISHED,
      winner: 'ben',
      vote: { readyPlayerIds: [] },
    });
    open();

    expect(screen.getByText(postGame.winner('Ben'))).toBeTruthy();
    expect(button(postGame.rematch)).toBeTruthy();
    expect(button(inGame.lobby)).toBeTruthy();
    click(postGame.leave);
    acknowledge(EVENTS.ROOM_LEAVE, { ok: true });
    expect(currentRoom()).toBeNull();
    expect(path()).toBe('/farm');
  });

  it('offers spectators no choices', () => {
    enterRoom({
      state: ROOM_STATES.FINISHED,
      players: [BEN],
      spectators: [ME],
      vote: { readyPlayerIds: [] },
    });
    open();

    for (const name of [postGame.rematch, inGame.lobby, postGame.leave]) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
  });
});
