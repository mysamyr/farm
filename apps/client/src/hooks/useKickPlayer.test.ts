import { useModalStore } from '@game/client-core/store';
import { ERROR, EVENTS } from '@game/shared/constants';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';

import { fakeSocket } from '../../../../test/fake-socket.js';
import { BEN, resetApp, snackbar, t } from '../test/harness.js';

import { useKickPlayer } from './index.js';

beforeEach(resetApp);

const acknowledge = (event: string, response: object) =>
  act(() => fakeSocket.acknowledge(event, response));

it('kicks a player after confirmation', () => {
  const { result } = renderHook(() => useKickPlayer());
  result.current('room', BEN);
  expect(fakeSocket.emit).not.toHaveBeenCalled();

  const { props } = useModalStore.getState().modal!;
  expect(props).toMatchObject({ message: t.kick.confirmMessage('Ben') });
  (props as { onConfirm: () => void }).onConfirm();

  expect(fakeSocket.sent(EVENTS.ROOM_KICK)).toEqual([
    { roomId: 'room', playerId: 'ben' },
  ]);
  acknowledge(EVENTS.ROOM_KICK, { ok: false, error: ERROR.CANNOT_START });
  expect(snackbar()).toBe(t.errors[ERROR.CANNOT_START]);
});
