import {
  ERROR,
  EVENTS,
  GameId,
  NOTIFICATION_TYPES,
  ROOM_STATES,
} from '@game/shared/constants';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createArenaPlayer,
  createArenaRoom,
  LOADOUT,
} from '../../../test/arena-fixtures.js';
import { createGameContext } from '../../../test/game-context.js';
import { EffectId, SkillId } from '../shared/index.js';

import { handleAction } from './handlers.js';

function setup({ ready = true } = {}) {
  const a = createArenaPlayer('a', { ready });
  const b = createArenaPlayer('b', { ready });
  const room = createArenaRoom([a, b]);
  return { a, b, room, ...createGameContext(handleAction, room) };
}

beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(0.99);
});

it('ignores missing rooms and rooms of other games', () => {
  const other = { ...setup().room, game: GameId.farm };
  const action = { type: 'USE_SKILL', skill: SkillId.attack };

  expect(
    createGameContext(handleAction, null).act('a', action)
  ).toBeUndefined();
  expect(
    createGameContext(handleAction, other).act('a', action)
  ).toBeUndefined();
});

describe('PLAYER_UPDATE', () => {
  const prepare = { type: 'PLAYER_UPDATE', ready: true, skills: LOADOUT };

  it('locks in a valid loadout and can release it again', () => {
    const { a, room, act, emitGameState } = setup({ ready: false });

    expect(act('a', prepare)).toEqual({ ok: true });
    expect(a).toMatchObject({ ready: true, loadout: LOADOUT });
    expect(emitGameState).toHaveBeenCalledWith(room);

    expect(act('a', { type: 'PLAYER_UPDATE', ready: false })?.ok).toBe(true);
    expect(a).toMatchObject({
      ready: false,
      loadout: [],
      skills: [],
      statuses: [],
    });
  });

  it('rejects an invalid loadout', () => {
    const { a, act } = setup({ ready: false });

    expect(act('a', { ...prepare, skills: [SkillId.heal] })?.ok).toBe(false);
    expect(a.ready).toBe(false);
  });

  it('cannot change once the fight has started', () => {
    const { a, act } = setup();

    expect(act('a', { type: 'PLAYER_UPDATE', ready: false })?.ok).toBe(false);
    expect(a.ready).toBe(true);
  });

  it('needs a running game and a player', () => {
    const { room, act } = setup({ ready: false });

    expect(act('stranger', prepare)?.error).toBe(ERROR.PLAYER_NOT_FOUND);
    room.state = ROOM_STATES.IDLE;
    expect(act('a', prepare)?.error).toBe(ERROR.GAME_NOT_RUNNING);
  });

  // Known bug: the payload is not validated, so the handler throws.
  it.fails('refuses to ready up without skills', () => {
    const { act } = setup({ ready: false });

    expect(act('a', { type: 'PLAYER_UPDATE', ready: true })?.ok).toBe(false);
  });
});

describe('USE_SKILL', () => {
  const use = (skill: string) => ({ type: 'USE_SKILL', skill, target: 'b' });

  it('resolves the turn and publishes the state', () => {
    const { b, room, act, emitGameState } = setup();

    expect(act('a', use(SkillId.attack))).toEqual({ ok: true });
    expect(b.hp).toBe(90);
    expect(emitGameState).toHaveBeenCalledWith(room);
  });

  it('announces the winner', () => {
    const { b, room, act, emitToRoom } = setup();
    b.hp = 10;

    act('a', use(SkillId.attack));

    expect(room).toMatchObject({ state: ROOM_STATES.FINISHED, winner: 'a' });
    expect(emitToRoom).toHaveBeenCalledWith('room', EVENTS.NOTIFICATION, {
      type: NOTIFICATION_TYPES.GAME_FINISHED,
      data: 'Player a',
    });
  });

  it('is refused out of turn or when the game is over', () => {
    const { room, act } = setup();

    expect(act('b', use(SkillId.attack))?.error).toBe(ERROR.NOT_YOUR_TURN);
    room.state = ROOM_STATES.FINISHED;
    expect(act('a', use(SkillId.attack))?.error).toBe(ERROR.GAME_NOT_RUNNING);
  });

  it('is refused for skills that are unknown, passive, missing or cooling', () => {
    const { a, b, act } = setup();
    a.skills.push({ id: SkillId.knockback, cooldown: 1 });

    for (const skill of ['nuke', SkillId.thorns, SkillId.heal, 'knockback']) {
      expect(act('a', use(skill))).toEqual({ ok: false });
    }
    expect(b.hp).toBe(100);
  });

  it('leaves a stunned player only the skip', () => {
    const { a, act } = setup();
    a.statuses.push({ type: EffectId.stun, value: 0, remainingDuration: 1 });

    expect(act('a', use(SkillId.attack))?.ok).toBe(false);
    expect(act('a', use(SkillId.skip))?.ok).toBe(true);
  });
});
