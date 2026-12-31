import { ROOM_STATES } from '@game/shared/constants';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createArenaPlayer,
  createArenaRoom,
  LOADOUT,
} from '../../../test/arena-fixtures.js';
import {
  EffectId,
  GAME_RULES,
  getPlayerMaxHp,
  LogEffectKind,
  type Player,
  SkillId,
  StatId,
} from '../shared/index.js';

import {
  addRoomFields,
  applySkillSelection,
  initGameState,
  processPlayerTurn,
  removePlayerFromOrder,
  updateRoomOrderId,
} from './engine.js';
import { getPlayerStats } from './helpers.js';

type Options = Parameters<typeof createArenaPlayer>[1];

function duel(attacker: Options = {}, defender: Options = {}) {
  const a = createArenaPlayer('a', attacker);
  const b = createArenaPlayer('b', defender);
  const room = createArenaRoom([a, b]);
  return {
    a,
    b,
    room,
    use: (skill: SkillId) => processPlayerTurn(room, skill),
    lastEffects: () => room.steps.at(-1)!.effects,
  };
}

const statusOf = (player: Player, type: EffectId | StatId) =>
  player.statuses.find(status => status.type === type);

const cooldownOf = (player: Player, id: SkillId) =>
  player.skills.find(skill => skill.id === id)?.cooldown;

// High rolls: nothing crits or dodges unless a test says so.
beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(0.99);
});

describe('room setup', () => {
  it('uses the default rules', () => {
    expect(addRoomFields()).toEqual({
      order: [],
      turn: 0,
      steps: [],
      rules: {
        [GAME_RULES.ZERO_COOLDOWN]: false,
        [GAME_RULES.PASSIVE_SKILL_COUNT]: 2,
      },
    });
  });

  it('clears the previous match when a game starts', () => {
    const { a, room, use } = duel({ hp: 3, eliminated: true });
    use(SkillId.attack);
    room.winner = 'b';

    initGameState(room);

    expect(room).not.toHaveProperty('winner');
    expect(room.steps).toEqual([]);
    expect(room.order.toSorted()).toEqual(['a', 'b']);
    expect(a).toEqual({
      id: 'a',
      name: 'Player a',
      hp: 100,
      skills: [],
      loadout: [],
      statuses: [],
      ready: false,
      eliminated: false,
    });
  });
});

describe('applySkillSelection', () => {
  it('starts selected skills on cooldown and applies passives', () => {
    const player = createArenaPlayer('a');

    applySkillSelection(player, LOADOUT, false);

    expect(player.loadout).toEqual(LOADOUT);
    expect(player.skills).toEqual([
      { id: SkillId.attack, cooldown: 0 },
      { id: SkillId.skip, cooldown: 0 },
      { id: SkillId.bleed_strike, cooldown: 2 },
      { id: SkillId.viper_strike, cooldown: 2 },
      { id: SkillId.knockback, cooldown: 4 },
      { id: SkillId.heal, cooldown: 3 },
    ]);
    expect(getPlayerStats(player)).toMatchObject({ attack: 9, armor: 5 });
  });

  it('starts everything ready under the zero cooldown rule', () => {
    const player = createArenaPlayer('a');

    applySkillSelection(player, LOADOUT, true);

    expect(player.skills.every(skill => skill.cooldown === 0)).toBe(true);
  });
});

describe('direct damage', () => {
  it('hits the opponent, logs the step and passes the turn', () => {
    const { b, room, use } = duel();

    expect(use(SkillId.attack)).toEqual({ eliminated: [] });

    expect(b.hp).toBe(90);
    expect(room.turn).toBe(1);
    expect(room.steps).toEqual([
      {
        step: 1,
        playerId: 'a',
        playerName: 'Player a',
        skillId: SkillId.attack,
        targetId: 'b',
        targetName: 'Player b',
        effects: [
          {
            kind: LogEffectKind.damage,
            target: 'opponent',
            value: 10,
            isCrit: false,
          },
        ],
        hpBefore: [
          { playerId: 'a', playerName: 'Player a', hp: 100 },
          { playerId: 'b', playerName: 'Player b', hp: 100 },
        ],
        hpAfter: [
          { playerId: 'a', playerName: 'Player a', hp: 100 },
          { playerId: 'b', playerName: 'Player b', hp: 90 },
        ],
      },
    ]);
  });

  it.each<[string, Options, Options, number]>([
    ['armor reduces it', {}, { passives: [SkillId.plating] }, 95],
    [
      'pierce ignores armor',
      { passives: [SkillId.pierce] },
      { passives: [SkillId.plating] },
      90,
    ],
    ['attack raises it', { passives: [SkillId.strong] }, {}, 84],
    ['berserk raises it', { hp: 10, passives: [SkillId.berserk] }, {}, 87],
    [
      'resistance reduces it',
      {},
      { statuses: [{ type: EffectId.resistance, value: 30 }] },
      93,
    ],
  ])('%s', (_name, attacker, defender, hp) => {
    const { b, use } = duel(attacker, defender);

    use(SkillId.attack);

    expect(b.hp).toBe(hp);
  });

  it('doubles on a critical hit', () => {
    vi.mocked(Math.random).mockReturnValue(0);
    const { b, use, lastEffects } = duel({ passives: [SkillId.assassin] });

    use(SkillId.attack);

    expect(b.hp).toBe(80);
    expect(lastEffects()[0]).toMatchObject({ isCrit: true });
  });

  it('is avoided completely by a dodge', () => {
    vi.mocked(Math.random).mockReturnValue(0);
    const { b, use, lastEffects } = duel({}, { passives: [SkillId.assassin] });

    use(SkillId.viper_strike);

    expect(b.hp).toBe(100);
    expect(statusOf(b, EffectId.poison)).toBeUndefined();
    expect(lastEffects()).toEqual([
      { kind: LogEffectKind.dodge, target: 'opponent' },
    ]);
  });

  it('heals through life steal and leech', () => {
    const vampire = duel({ hp: 50 });
    vampire.use(SkillId.vampiric_strike);
    expect(vampire.a.hp).toBe(55);

    const leech = duel({ hp: 50, passives: [SkillId.leech] });
    leech.use(SkillId.attack);
    expect(leech.a.hp).toBe(54);
  });

  it('is returned by thorns, half as much through pierce', () => {
    const thorns = { passives: [SkillId.thorns] };
    const plain = duel({}, thorns);
    plain.use(SkillId.attack);
    expect(plain.a.hp).toBe(97);

    const piercing = duel({ passives: [SkillId.pierce] }, thorns);
    piercing.use(SkillId.attack);
    expect(piercing.a.hp).toBe(99);
  });
});

describe('effects over time', () => {
  it('poison hurts on each of the victim’s turns', () => {
    const { b, use } = duel();

    use(SkillId.viper_strike);
    expect(b.hp).toBe(94);
    expect(statusOf(b, EffectId.poison)).toMatchObject({
      remainingDuration: 5,
    });

    use(SkillId.skip);
    expect(b.hp).toBe(89);
    expect(statusOf(b, EffectId.poison)).toMatchObject({
      remainingDuration: 4,
    });
  });

  it('bleed scales with current hp, but deals at least 5', () => {
    const healthy = duel();
    healthy.use(SkillId.bleed_strike);
    healthy.use(SkillId.skip);
    expect(healthy.b.hp).toBe(92 - 13);

    const weak = duel({}, { hp: 20 });
    weak.use(SkillId.bleed_strike);
    weak.use(SkillId.skip);
    expect(weak.b.hp).toBe(12 - 5);
  });

  it('ignition grows every turn', () => {
    const { b, use } = duel();

    use(SkillId.ignite);
    use(SkillId.skip);
    expect(b.hp).toBe(98);
    use(SkillId.skip);
    use(SkillId.skip);
    expect(b.hp).toBe(94);
  });

  it('refreshes poison instead of stacking it', () => {
    const { b, use } = duel();

    use(SkillId.viper_strike);
    use(SkillId.skip);
    use(SkillId.viper_strike);

    const poison = b.statuses.filter(({ type }) => type === EffectId.poison);
    expect(poison).toHaveLength(1);
    expect(poison[0]).toMatchObject({ remainingDuration: 5 });
  });

  it('regeneration starts on the turn after it was cast', () => {
    const { a, use } = duel({ hp: 50 });

    use(SkillId.regeneration);
    expect(a.hp).toBe(55);
    use(SkillId.skip);
    use(SkillId.skip);
    expect(a.hp).toBe(61);
  });

  it('can knock out the acting player', () => {
    const { a, use } = duel({
      hp: 5,
      statuses: [{ type: EffectId.poison, value: 5, remainingDuration: 2 }],
    });

    expect(use(SkillId.skip)).toEqual({ eliminated: ['a'], winnerId: 'b' });
    expect(a.eliminated).toBe(true);
  });

  it('expire after their last turn', () => {
    const { a, use } = duel({
      statuses: [{ type: EffectId.stun, value: 0, remainingDuration: 1 }],
    });

    use(SkillId.skip);

    expect(a.statuses).toEqual([]);
  });
});

describe('defensive effects', () => {
  const resistance = { type: EffectId.resistance, value: 30 } as const;
  const reflection = { type: EffectId.reflection, value: 0 } as const;

  it('resistance blocks new poison, bleed and ignition', () => {
    for (const [skill, effect] of [
      [SkillId.viper_strike, EffectId.poison],
      [SkillId.bleed_strike, EffectId.bleed],
      [SkillId.ignite, EffectId.ignition],
    ] as const) {
      const { b, use, lastEffects } = duel({}, { statuses: [resistance] });

      use(skill);

      expect(statusOf(b, effect)).toBeUndefined();
      expect(lastEffects()).toContainEqual({
        kind: LogEffectKind.resist,
        target: 'opponent',
        status: effect,
      });
    }
  });

  it('reflection sends debuffs back, but not the damage', () => {
    const { a, b, use } = duel({}, { statuses: [reflection] });

    use(SkillId.viper_strike);

    expect(b.hp).toBe(94);
    expect(statusOf(b, EffectId.poison)).toBeUndefined();
    expect(statusOf(a, EffectId.poison)).toMatchObject({ value: 5 });
    expect(a.hp).toBe(100);
  });

  it('reflection sends back lowered stats', () => {
    const { a, b, use } = duel({}, { statuses: [reflection] });

    use(SkillId.corrosion);

    expect(getPlayerStats(a).armor).toBe(-5);
    expect(getPlayerStats(b).armor).toBe(0);
  });

  it('aegis shortens debuffs and extends buffs', () => {
    const aegis = { passives: [SkillId.aegis] };
    const victim = duel({}, aegis);
    victim.use(SkillId.viper_strike);
    expect(statusOf(victim.b, EffectId.poison)?.remainingDuration).toBe(4);

    const caster = duel(aegis);
    caster.use(SkillId.reflect);
    expect(statusOf(caster.a, EffectId.reflection)?.remainingDuration).toBe(3);
  });

  it('cleanse removes temporary effects and keeps passives', () => {
    const { a, use } = duel({
      hp: 50,
      passives: [SkillId.plating],
      statuses: [{ type: EffectId.poison, value: 5, remainingDuration: 3 }],
    });

    use(SkillId.cleanse);

    expect(a.hp).toBe(60);
    expect(a.statuses.map(({ type }) => type)).toEqual([
      StatId.armor,
      StatId.attack,
      EffectId.resistance,
    ]);
  });
});

describe('healing', () => {
  it('stops at full health', () => {
    const { a, use, lastEffects } = duel({ hp: 95 });

    use(SkillId.heal);

    expect(a.hp).toBe(100);
    expect(lastEffects()).toEqual([
      { kind: LogEffectKind.heal, target: 'self', value: 5 },
    ]);
  });

  // Known bug: bonus hp is counted in both the cap and the total, so a
  // Toughened player can be healed from 120 to a hidden 140.
  it.fails('stops at full health with bonus hp', () => {
    const { a, use } = duel({ passives: [SkillId.toughened] });

    use(SkillId.heal);

    expect(getPlayerStats(a).hp).toBeLessThanOrEqual(getPlayerMaxHp(a));
  });
});

describe('cooldowns', () => {
  const skills = [SkillId.viper_strike, SkillId.meditation, SkillId.knockback];

  it('restarts the used skill and ticks the others', () => {
    const { a, use } = duel({ skills });
    a.skills.find(({ id }) => id === SkillId.knockback)!.cooldown = 3;

    use(SkillId.viper_strike);

    expect(cooldownOf(a, SkillId.viper_strike)).toBe(2);
    expect(cooldownOf(a, SkillId.knockback)).toBe(2);
  });

  it('do not tick while stunned', () => {
    const { a, use } = duel({
      skills,
      statuses: [{ type: EffectId.stun, value: 0, remainingDuration: 1 }],
    });
    a.skills.find(({ id }) => id === SkillId.knockback)!.cooldown = 3;

    use(SkillId.skip);

    expect(cooldownOf(a, SkillId.knockback)).toBe(3);
  });

  it('are shortened further by meditation', () => {
    const { a, use } = duel({ skills });
    a.skills.find(({ id }) => id === SkillId.knockback)!.cooldown = 3;

    use(SkillId.meditation);

    expect(cooldownOf(a, SkillId.knockback)).toBe(1);
    expect(cooldownOf(a, SkillId.meditation)).toBe(1);
  });
});

describe('knockouts', () => {
  it('ends a duel', () => {
    const { b, use } = duel({}, { hp: 10 });

    expect(use(SkillId.attack)).toEqual({ eliminated: ['b'], winnerId: 'a' });
    expect(b.eliminated).toBe(true);
  });

  it('favours the acting player when both fall', () => {
    const { use } = duel({ hp: 1 }, { hp: 10, passives: [SkillId.thorns] });

    expect(use(SkillId.attack)).toEqual({
      eliminated: ['a', 'b'],
      winnerId: 'a',
    });
  });

  it('continues with three players and skips the eliminated one', () => {
    const players = [
      createArenaPlayer('a'),
      createArenaPlayer('b', { hp: 10 }),
      createArenaPlayer('c'),
    ];
    const room = createArenaRoom(players);

    expect(processPlayerTurn(room, SkillId.attack, 'b')).toEqual({
      eliminated: ['b'],
    });
    expect(room.order[room.turn]).toBe('c');
  });
});

describe('turn order', () => {
  const trio = () =>
    createArenaRoom(['a', 'b', 'c'].map(id => createArenaPlayer(id)));

  it('returns the last player standing as the winner', () => {
    const room = trio();
    room.players[2]!.eliminated = true;
    room.players.shift();

    expect(removePlayerFromOrder(room, 'a')?.id).toBe('b');
  });

  it('has no winner while two players fight or the room is idle', () => {
    const room = trio();
    room.players.shift();
    expect(removePlayerFromOrder(room, 'a')).toBeUndefined();

    room.state = ROOM_STATES.IDLE;
    room.players.shift();
    expect(removePlayerFromOrder(room, 'b')).toBeUndefined();
  });

  // Known bug: the turn index is not shifted, so the active player is skipped.
  it.fails('keeps the active player when someone before them leaves', () => {
    const room = trio();
    room.turn = 1;

    removePlayerFromOrder(room, 'a');

    expect(room.order[room.turn]).toBe('b');
  });

  it('replaces the id of a reconnected player', () => {
    const room = trio();

    updateRoomOrderId(room, 'b', 'b2');

    expect(room.order).toEqual(['a', 'b2', 'c']);
  });
});
