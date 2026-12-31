import { describe, expect, it, vi } from 'vitest';

import {
  createArenaPlayer,
  createArenaRoom,
  LOADOUT,
} from '../../../test/arena-fixtures.js';
import {
  DEFAULT_PLAYER_STATS,
  EffectId,
  SKILLS,
  SkillId,
  StatId,
} from '../shared/index.js';

import {
  calculateDamage,
  getBerserk,
  getNextAliveTargetId,
  getPlayerMinHp,
  getPlayerStats,
  getResistance,
  isDead,
  isStunned,
  isValidSkillSelection,
  resolveTarget,
  rollChance,
  skillTargetsOpponent,
} from './helpers.js';

describe('isValidSkillSelection', () => {
  const [bleed, viper, knockback, heal, strong, plating] = LOADOUT as [
    SkillId,
    SkillId,
    SkillId,
    SkillId,
    SkillId,
    SkillId,
  ];

  it('accepts three active, one healing and the agreed passive skills', () => {
    expect(isValidSkillSelection(LOADOUT, 2)).toBe(true);
    expect(isValidSkillSelection([bleed, viper, knockback, heal], 0)).toBe(
      true
    );
  });

  it.each<[string, SkillId[], number]>([
    ['too few active skills', [bleed, viper, heal, strong, plating], 2],
    ['no healing skill', [bleed, viper, knockback, strong, plating], 2],
    ['two healing skills', [...LOADOUT, SkillId.cleanse], 2],
    ['the wrong passive count', LOADOUT, 1],
    ['a passive count above the limit', LOADOUT, 5],
    ['a fractional passive count', LOADOUT, 1.5],
    ['duplicates', [bleed, bleed, knockback, heal, strong, plating], 2],
    ['base skills', [bleed, viper, SkillId.attack, heal, strong, plating], 2],
    [
      'unknown skills',
      [bleed, viper, 'nuke' as SkillId, heal, strong, plating],
      2,
    ],
  ])('rejects %s', (_name, skills, passiveCount) => {
    expect(isValidSkillSelection(skills, passiveCount)).toBe(false);
  });
});

describe('player stats', () => {
  it('sums the statuses of each stat', () => {
    const player = createArenaPlayer('a', {
      hp: 50,
      passives: [SkillId.toughened, SkillId.plating],
    });

    expect(getPlayerStats(player)).toMatchObject({
      hp: 70,
      armor: 8,
      attack: 3,
    });
  });

  // Known bug: the client shows 5% crit and dodge that the server never rolls.
  it.fails('starts from the default stats shown to players', () => {
    expect(getPlayerStats(createArenaPlayer('a'))).toEqual(
      DEFAULT_PLAYER_STATS
    );
  });

  it('lets bonus hp absorb damage below zero', () => {
    const player = createArenaPlayer('a', {
      hp: -19,
      passives: [SkillId.toughened],
    });

    expect(getPlayerMinHp(player)).toBe(-20);
    expect(isDead(player)).toBe(false);
    player.hp = -20;
    expect(isDead(player)).toBe(true);
  });

  it('ignores expired effects', () => {
    const player = createArenaPlayer('a', {
      statuses: [
        { type: EffectId.stun, value: 0, remainingDuration: 0 },
        { type: EffectId.resistance, value: 30, remainingDuration: 0 },
        { type: EffectId.resistance, value: 20, remainingDuration: 1 },
      ],
    });

    expect(isStunned(player)).toBe(false);
    expect(getResistance(player)).toBe(20);
  });

  it.each([
    [100, 0],
    [75, 5],
    [50, 10],
    [25, 20],
    [10, 30],
  ])('gives a berserker at %i hp a %i%% bonus', (hp, bonus) => {
    const berserker = createArenaPlayer('a', {
      hp,
      passives: [SkillId.berserk],
    });

    expect(getBerserk(berserker)).toBe(bonus);
    expect(getBerserk(createArenaPlayer('b', { hp }))).toBe(0);
  });
});

describe('calculateDamage', () => {
  it.each<[string, Parameters<typeof calculateDamage>, number]>([
    ['adds attack and subtracts armor', [10, 6, 5, false, 0, 0], 11],
    ['doubles critical hits', [10, 0, 0, true, 0, 0], 20],
    ['applies berserk', [10, 0, 0, false, 0, 30], 13],
    ['applies resistance', [10, 0, 0, false, 30, 0], 7],
    ['always deals at least 1', [5, 0, 50, false, 0, 0], 1],
    ['deals 1 through full resistance', [10, 0, 0, false, 150, 0], 1],
  ])('%s', (_name, args, expected) => {
    expect(calculateDamage(...args)).toBe(expected);
  });
});

describe('rollChance', () => {
  it('succeeds strictly below the chance', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.1499);
    expect(rollChance(15)).toBe(true);
    random.mockReturnValue(0.15);
    expect(rollChance(15)).toBe(false);
    random.mockReturnValue(0);
    expect(rollChance(0)).toBe(false);
  });
});

describe('targeting', () => {
  function setup() {
    const [a, b, c] = ['a', 'b', 'c'].map(id => createArenaPlayer(id));
    return { a: a!, b: b!, c: c!, room: createArenaRoom([a!, b!, c!]) };
  }

  it('picks the next living player in turn order', () => {
    const { b, c, room } = setup();

    expect(getNextAliveTargetId(room, 'a')).toBe('b');
    expect(getNextAliveTargetId(room, 'c')).toBe('a');
    b.eliminated = true;
    expect(getNextAliveTargetId(room, 'a')).toBe('c');
    c.eliminated = true;
    expect(getNextAliveTargetId(room, 'a')).toBeUndefined();
  });

  it('honours a valid target and replaces an invalid one', () => {
    const { b, c, room } = setup();

    expect(resolveTarget(room, 'a', 'c')).toBe(c);
    expect(resolveTarget(room, 'a', 'a')).toBe(b);
    expect(resolveTarget(room, 'a', 'stranger')).toBe(b);
    c.eliminated = true;
    expect(resolveTarget(room, 'a', 'c')).toBe(b);
  });

  it('knows which skills need an opponent', () => {
    expect(skillTargetsOpponent(SKILLS[SkillId.ignite].actions)).toBe(true);
    expect(skillTargetsOpponent(SKILLS[SkillId.rage].actions)).toBe(false);
    expect(SKILLS[SkillId.rage].actions[0]).toMatchObject({
      stat: StatId.attack,
    });
  });
});
