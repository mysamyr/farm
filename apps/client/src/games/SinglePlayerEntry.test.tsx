import { ERROR, EVENTS, ROOM_STATES } from '@game/shared/constants';
import { act, fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fakeSocket } from '../../../../test/fake-socket.js';
import {
  currentRoom,
  enterRoom,
  path,
  renderAt,
  resetApp,
  snackbar,
  t,
} from '../test/harness.js';

import { SinglePlayerEntry } from './SinglePlayerEntry.js';

beforeEach(resetApp);

const open = () =>
  renderAt(
    '/shikaku/play',
    <SinglePlayerEntry>
      <p>Puzzle</p>
    </SinglePlayerEntry>
  );

describe('SinglePlayerEntry', () => {
  it('starts at once without a room', () => {
    open();
    expect(screen.getByText('Puzzle')).toBeTruthy();
  });

  const leaveAndPlay = () =>
    act(() => {
      fireEvent.click(
        screen.getByRole('button', { name: t.singlePlayer.leaveAndPlay })
      );
      return Promise.resolve();
    });

  it('start after leaving the current room', async () => {
    enterRoom();
    fakeSocket.emitWithAck.mockResolvedValue({ ok: true });
    open();
    expect(screen.queryByText('Puzzle')).toBeNull();

    await leaveAndPlay();

    expect(fakeSocket.emitWithAck).toHaveBeenCalledWith(EVENTS.ROOM_LEAVE, {
      roomId: 'room',
    });
    expect(currentRoom()).toBeNull();
    expect(await screen.findByText('Puzzle')).toBeTruthy();
  });

  it('do not start when leaving fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    enterRoom();
    fakeSocket.emitWithAck
      .mockResolvedValueOnce({ ok: false, error: ERROR.CANNOT_START })
      .mockRejectedValueOnce(new Error('Timeout'));
    open();

    await leaveAndPlay();
    expect(snackbar()).toBe(t.errors[ERROR.CANNOT_START]);
    await leaveAndPlay();
    expect(snackbar()).toBe(t.singlePlayer.leaveFailed);
    expect(screen.queryByText('Puzzle')).toBeNull();
  });

  it.each([
    [ROOM_STATES.IDLE, '/farm'],
    [ROOM_STATES.RUNNING, '/farm/play'],
  ])('can be cancelled to return to a room that is %s', (state, to) => {
    enterRoom({ state });
    open();
    fireEvent.click(screen.getByRole('button', { name: t.cancel }));
    expect(path()).toBe(to);
  });
});
