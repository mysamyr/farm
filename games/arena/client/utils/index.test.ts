import { describe, expect, it } from 'vitest';

import {
  createArenaPlayer,
  createArenaRoom,
} from '../../../../test/arena-fixtures.js';
import {
  ActionTarget,
  LogEffectKind,
  type LogStep,
  SkillId,
  StatId,
} from '../../shared/index.js';

import {
  getActivePlayerId,
  getCurrentPlayer,
  getDefaultTargetId,
  getOpponentsInTurnOrder,
  getPlayerFxKeys,
  getPlayerStats,
  getPreviewPlayer,
  isAllPlayersReady,
} from './index.js';

describe('utils', () => {
  function setup() {
    const [a, me, c] = ['a', 'me', 'c'].map(id => createArenaPlayer(id));
    return { a: a!, me: me!, c: c!, room: createArenaRoom([a!, me!, c!]) };
  }

  it('adds statuses to the base stats', () => {
    const player = createArenaPlayer('a', {
      hp: 60,
      passives: [SkillId.plating],
    });

    expect(getPlayerStats(player)).toMatchObject({ hp: 60, armor: 5 });
  });

  it('previews a loadout at full health without changing the player', () => {
    const player = createArenaPlayer('a', { hp: 1 });
    const preview = getPreviewPlayer(player, [SkillId.toughened]);

    expect(getPlayerStats(preview).hp).toBe(120);
    expect(preview.statuses.map(({ type }) => type)).toContain(StatId.hp);
    expect(player).toMatchObject({ hp: 1, statuses: [] });
  });

  it('finds the current and the active player', () => {
    const { me, room } = setup();

    expect(getCurrentPlayer(room)).toBe(me);
    expect(getActivePlayerId(room)).toBe('a');
  });

  it('lists opponents starting from whoever acts next', () => {
    const { a, c, room } = setup();

    expect(getOpponentsInTurnOrder(room, 'me')).toEqual([c, a]);
    expect(getOpponentsInTurnOrder(room, 'watcher')).toHaveLength(3);
  });

  it('targets the next living opponent', () => {
    const { a, c, room } = setup();

    expect(getDefaultTargetId(room, 'me')).toBe('c');
    c.eliminated = true;
    expect(getDefaultTargetId(room, 'me')).toBe('a');
    a.eliminated = true;
    expect(getDefaultTargetId(room, 'me')).toBeUndefined();
  });

  it('waits for everyone to be ready', () => {
    const { a, room } = setup();

    expect(isAllPlayersReady(room)).toBe(true);
    a.ready = false;
    expect(isAllPlayersReady(room)).toBe(false);
  });

  it('animates direct hits and heals of the last step only', () => {
    const { room } = setup();
    const step: LogStep = {
      step: 4,
      playerId: 'me',
      playerName: 'Player me',
      skillId: SkillId.attack,
      targetId: 'a',
      targetName: 'Player a',
      effects: [
        {
          kind: LogEffectKind.damage,
          target: ActionTarget.opponent,
          value: 20,
          isCrit: true,
        },
        { kind: LogEffectKind.heal, target: ActionTarget.self, value: 5 },
        { kind: LogEffectKind.poison, target: ActionTarget.self, value: 5 },
      ],
    };

    expect(getPlayerFxKeys(room, 'a')).toBeUndefined();
    room.steps = [step];
    expect(getPlayerFxKeys(room, 'a')).toEqual({
      strike: '4-a',
      crit: '4-a',
    });
    expect(getPlayerFxKeys(room, 'me')).toEqual({ heal: '4-me' });
    expect(getPlayerFxKeys(room, 'c')).toBeUndefined();
  });
});
