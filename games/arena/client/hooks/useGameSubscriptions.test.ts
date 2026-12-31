import { useIdentityStore, useRoomsStore } from '@game/client-core/store';
import { EVENTS, GameId, NOTIFICATION_TYPES } from '@game/shared/constants';
import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import {
  createArenaPlayer,
  createArenaRoom,
} from '../../../../test/arena-fixtures.js';
import { fakeSocket } from '../../../../test/fake-socket.js';

import { useGameSubscriptions } from './useGameSubscriptions.js';

it('stores game states and celebrates the current user’s win', () => {
  const onCurrentUserWon = vi.fn();
  const room = createArenaRoom([createArenaPlayer('me')]);
  useRoomsStore.setState({ currentRoom: room });
  useIdentityStore.setState({ identity: { id: 'user', username: 'Anna' } });
  const { unmount } = renderHook(() =>
    useGameSubscriptions({ onCurrentUserWon })
  );
  const finish = (data: string) =>
    act(() =>
      fakeSocket.receive(EVENTS.NOTIFICATION, {
        type: NOTIFICATION_TYPES.GAME_FINISHED,
        data,
      })
    );

  finish('Ben');
  expect(onCurrentUserWon).not.toHaveBeenCalled();
  finish('Anna');
  expect(onCurrentUserWon).toHaveBeenCalledOnce();

  const state = { ...room, game: GameId.farm };
  act(() => fakeSocket.receive(EVENTS.GAME_STATE_UPDATE, { state }));
  expect(useRoomsStore.getState().currentRoom).toBe(state);
  finish('Anna');
  expect(onCurrentUserWon).toHaveBeenCalledOnce();

  unmount();
  expect(fakeSocket.listenerCount(EVENTS.NOTIFICATION)).toBe(0);
});
