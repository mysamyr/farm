import {
  useIdentityStore,
  useRoomsStore,
  useSnackbarStore,
} from '@game/client-core/store';
import { EVENTS, GameId, NOTIFICATION_TYPES } from '@game/shared/constants';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fakeSocket } from '../../../../test/fake-socket.js';
import {
  createFarmPlayer,
  createFarmRoom,
} from '../../../../test/farm-fixtures.js';
import { FARM_NOTIFICATION_TYPES } from '../../shared/index.js';

import { useGameSubscriptions } from './useGameSubscriptions.js';

describe('useGameSubscriptions', () => {
  const onCurrentUserWon = vi.fn();
  const room = createFarmRoom([createFarmPlayer('me')]);

  beforeEach(() => {
    onCurrentUserWon.mockReset();
    useRoomsStore.setState({ currentRoom: room });
    useIdentityStore.setState({ identity: { id: 'user', username: 'Anna' } });
  });

  const start = () =>
    renderHook(() => useGameSubscriptions({ onCurrentUserWon }));
  const notify = (type: string, data: string) =>
    act(() => fakeSocket.receive(EVENTS.NOTIFICATION, { type, data }));

  it('stores new game states until it unmounts', () => {
    const { unmount } = start();
    const state = { ...room, turn: 5 };

    act(() => fakeSocket.receive(EVENTS.GAME_STATE_UPDATE, { state }));
    expect(useRoomsStore.getState().currentRoom).toBe(state);

    unmount();
    expect(fakeSocket.listenerCount(EVENTS.GAME_STATE_UPDATE)).toBe(0);
    expect(fakeSocket.listenerCount(EVENTS.NOTIFICATION)).toBe(0);
  });

  it('celebrates only the current user’s win in this game', () => {
    start();

    notify(NOTIFICATION_TYPES.GAME_FINISHED, 'Ben');
    expect(onCurrentUserWon).not.toHaveBeenCalled();
    notify(NOTIFICATION_TYPES.GAME_FINISHED, 'Anna');
    expect(onCurrentUserWon).toHaveBeenCalledOnce();

    act(() =>
      useRoomsStore.setState({ currentRoom: { ...room, game: GameId.arena } })
    );
    notify(NOTIFICATION_TYPES.GAME_FINISHED, 'Anna');
    expect(onCurrentUserWon).toHaveBeenCalledOnce();
  });

  it('reports a cancelled trade', () => {
    start();

    notify(FARM_NOTIFICATION_TYPES.TRADE_CANCELLED, 'Ben');

    expect(useSnackbarStore.getState().message).toContain('Ben');
  });
});
