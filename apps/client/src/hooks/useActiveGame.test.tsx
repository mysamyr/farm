import { EVENTS, GameId, ROOM_STATES } from '@game/shared/constants';
import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { fakeSocket } from '../../../../test/fake-socket.js';
import {
  currentRoom,
  enterRoom,
  path,
  renderAt,
  resetApp,
} from '../test/harness.js';

import { useActiveGame } from './index.js';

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

describe('useActiveGame', () => {
  it('reads the game from the path', () => {
    expect(renderHookAt('/farm/play', useActiveGame).current.activeGame).toBe(
      GameId.farm
    );
    expect(renderHookAt('/chess', useActiveGame).current.activeGame).toBeNull();
  });

  it('leaves an idle room when switching games', () => {
    enterRoom();
    const result = renderHookAt('/farm', useActiveGame);

    act(() => result.current.setActiveGame(GameId.arena));

    expect(path()).toBe('/arena');
    expect(fakeSocket.sent(EVENTS.ROOM_LEAVE)).toEqual([{ roomId: 'room' }]);
    acknowledge(EVENTS.ROOM_LEAVE, { ok: true });
    expect(currentRoom()).toBeNull();
  });

  it('keeps a running room', () => {
    enterRoom({ state: ROOM_STATES.RUNNING });
    const result = renderHookAt('/farm', useActiveGame);

    act(() => result.current.setActiveGame(GameId.shikaku));
    act(() => result.current.cleanupCurrentIdleRoom());

    expect(path()).toBe('/shikaku/play');
    expect(fakeSocket.emit).not.toHaveBeenCalled();
    expect(() => result.current.setActiveGame('chess' as GameId)).toThrow(
      'Unknown game'
    );
  });
});
