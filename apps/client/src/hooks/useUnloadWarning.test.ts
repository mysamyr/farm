import { ROOM_STATES } from '@game/shared/constants';
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { fakeSocket } from '../../../../test/fake-socket.js';
import { createRoom, resetApp } from '../test/harness.js';

import { useUnloadWarning } from './index.js';

beforeEach(resetApp);

describe('useUnloadWarning', () => {
  it.each([
    [ROOM_STATES.RUNNING, true],
    [ROOM_STATES.IDLE, false],
  ])('in a room that is %s warns: %s', (state, warns) => {
    renderHook(() => useUnloadWarning(createRoom({ state })));
    const event = new Event('beforeunload', { cancelable: true });

    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(warns);
  });

  it('reconnects when the page or the network is back', () => {
    const { unmount } = renderHook(() => useUnloadWarning(null));

    window.dispatchEvent(new Event('online'));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(fakeSocket.connect).toHaveBeenCalledTimes(2);

    unmount();
    window.dispatchEvent(new Event('online'));
    expect(fakeSocket.connect).toHaveBeenCalledTimes(2);
  });
});
