import { ERROR, EVENTS } from '@game/shared/constants';
import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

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

import { useRematchActions } from './index.js';

beforeEach(resetApp);

/** Runs a hook inside a router and returns its latest value. */
function renderHookAt<T>(route: string, useHook: () => T): { current: T } {
  const result = {} as { current: T };
  function Probe() {
    result.current = useHook();
    return null;
  }
  renderAt(route, <Probe />);
  return result;
}
const acknowledge = (event: string, response: object) =>
  act(() => fakeSocket.acknowledge(event, response));

describe('useRematchActions', () => {
  it.each([
    ['handleRematch', EVENTS.GAME_REMATCH],
    ['handleDeclineRematch', EVENTS.GAME_REMATCH_DECLINE],
    ['handleLobby', EVENTS.GAME_RETURN_TO_LOBBY],
  ] as const)('%s reports a refusal', (action, event) => {
    enterRoom();
    const result = renderHookAt('/farm/play', useRematchActions);

    result.current[action]();
    expect(fakeSocket.sent(event)).toEqual([{ roomId: 'room' }]);
    acknowledge(event, { ok: false, error: ERROR.CANNOT_START });
    expect(snackbar()).toBe(t.errors[ERROR.CANNOT_START]);
  });

  it('leaves to the game page', () => {
    enterRoom();
    const result = renderHookAt('/farm/play', useRematchActions);

    result.current.handleLeave();
    acknowledge(EVENTS.ROOM_LEAVE, { ok: true });

    expect(currentRoom()).toBeNull();
    expect(path()).toBe('/farm');
  });

  it('does nothing without a room', () => {
    const result = renderHookAt('/farm/play', useRematchActions);
    for (const action of Object.values(result.current)) action();
    expect(fakeSocket.emit).not.toHaveBeenCalled();
  });
});
