import { ROOM_STATES } from '@game/shared/constants';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createArenaPlayer,
  createArenaRoom,
  LOADOUT,
} from '../../../test/arena-fixtures.js';
import { createGameContext } from '../../../test/game-context.js';

import { handleAction } from './handlers.js';
import { projectRoomState } from './visibility.js';

function setup({ ready = true } = {}) {
  const a = createArenaPlayer('a', { ready });
  const b = createArenaPlayer('b', { ready });
  const room = createArenaRoom([a, b]);
  return { a, b, room, ...createGameContext(handleAction, room) };
}

beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(0.99);
});

describe('projectRoomState', () => {
  it('hides other loadouts from players during preparation', () => {
    const { a, b, room } = setup();
    a.ready = false;
    b.loadout = LOADOUT;

    const view = projectRoomState(room, 'a', 'player');

    expect(view.players[0]).toBe(a);
    expect(view.players[1]).toMatchObject({
      id: 'b',
      ready: true,
      loadout: [],
      skills: [],
      statuses: [],
    });
    expect(b.loadout).toBe(LOADOUT);
  });

  it('shows everything to spectators and once the fight starts', () => {
    const { a, room } = setup();
    expect(projectRoomState(room, 'a', 'player')).toBe(room);

    a.ready = false;
    expect(projectRoomState(room, 'watcher', 'spectator')).toBe(room);
    room.state = ROOM_STATES.FINISHED;
    expect(projectRoomState(room, 'a', 'player')).toBe(room);
  });
});
