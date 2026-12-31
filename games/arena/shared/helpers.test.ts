import { describe, expect, it } from 'vitest';

import { createArenaPlayer } from '../../../test/arena-fixtures.js';

import {
  ActionTarget,
  ActionValueSource,
  EffectId,
  SkillId,
  StatId,
} from './constants.js';
import {
  getIgnitionDamage,
  getPlayerMaxHp,
  getStatusesFromSkills,
  resolveActionValue,
} from './helpers.js';

describe('getIgnitionDamage', () => {
  it('grows with the multiplier up to 20', () => {
    const status = { type: EffectId.ignition, value: 3 };

    expect(getIgnitionDamage(status)).toBe(3);
    expect(getIgnitionDamage({ ...status, ignitionMultiplier: 4 })).toBe(12);
    expect(getIgnitionDamage({ ...status, ignitionMultiplier: 10 })).toBe(20);
  });
});

describe('getPlayerMaxHp', () => {
  it('adds every hp bonus to the base', () => {
    expect(getPlayerMaxHp(createArenaPlayer('a'))).toBe(100);
    expect(
      getPlayerMaxHp(
        createArenaPlayer('a', {
          passives: [SkillId.toughened, SkillId.fanatic],
        })
      )
    ).toBe(135);
  });
});

describe('resolveActionValue', () => {
  const self = createArenaPlayer('a', {
    hp: 51,
    passives: [SkillId.toughened],
  });
  const opponent = createArenaPlayer('b', { hp: 40 });
  const ctx = { self, opponent, damageDealt: 9 };

  it('uses fixed values as they are', () => {
    expect(
      resolveActionValue({ source: ActionValueSource.raw, amount: -7 }, ctx)
    ).toBe(-7);
    expect(
      resolveActionValue(
        { source: ActionValueSource.percent, percent: 30 },
        ctx
      )
    ).toBe(30);
  });

  it('rounds down shares of hp, stats and damage', () => {
    const own = { actor: ActionTarget.self, percent: 50 };

    expect(
      resolveActionValue({ source: ActionValueSource.currentHp, ...own }, ctx)
    ).toBe(35);
    expect(
      resolveActionValue({ source: ActionValueSource.maxHp, ...own }, ctx)
    ).toBe(60);
    expect(
      resolveActionValue(
        { source: ActionValueSource.stat, stat: StatId.armor, ...own },
        ctx
      )
    ).toBe(1);
    expect(
      resolveActionValue(
        { source: ActionValueSource.damageDealt, percent: 50 },
        ctx
      )
    ).toBe(4);
    expect(
      resolveActionValue(
        {
          source: ActionValueSource.currentHp,
          actor: ActionTarget.opponent,
          percent: 25,
        },
        ctx
      )
    ).toBe(10);
  });

  it.each([ActionValueSource.currentHp, ActionValueSource.maxHp] as const)(
    'treats %s of a missing opponent as zero',
    source => {
      expect(
        resolveActionValue(
          { source, actor: ActionTarget.opponent, percent: 50 },
          { self }
        )
      ).toBe(0);
    }
  );
});

describe('getStatusesFromSkills', () => {
  it('derives permanent statuses from passive skills only', () => {
    expect(
      getStatusesFromSkills(
        [SkillId.rage, SkillId.strong, SkillId.pierce],
        createArenaPlayer('a')
      )
    ).toEqual([
      { type: StatId.attack, value: 6 },
      { type: StatId.crit, value: 5 },
      { type: EffectId.pierce, value: 0 },
    ]);
  });
});
