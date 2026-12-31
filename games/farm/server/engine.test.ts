import { ERROR, ROOM_STATES } from '@game/shared/constants';
import { describe, expect, it } from 'vitest';

import {
  createFarmPlayer,
  createFarmRoom,
} from '../../../test/farm-fixtures.js';
import {
  ANIMALS,
  type DiceAnimals,
  GAME_RULES,
  type TradableAnimals,
} from '../shared/index.js';

import {
  addRoomFields,
  applyDiceResult,
  applyExchange,
  applyTrade,
  checkPlayerAction,
  initGameState,
  markWinner,
  removePlayerFromOrder,
  setNextTurn,
  updateRoomOrderId,
} from './engine.js';

const { DUCK, GOAT, PIG, HORSE, COW, SMALL_DOG, BIG_DOG, FOX, BEAR } = ANIMALS;

describe('room setup', () => {
  it('starts with every rule disabled', () => {
    expect(addRoomFields()).toEqual({
      order: [],
      turn: 0,
      rules: {
        [GAME_RULES.EXTRA_DUCK]: false,
        [GAME_RULES.ONE_EXCHANGE]: false,
        [GAME_RULES.UNLIMITED_CARDS]: false,
        [GAME_RULES.ALLOW_PLAYER_TRADE]: false,
      },
    });
  });

  it('clears the previous match when a game starts', () => {
    const room = createFarmRoom([
      createFarmPlayer('a', { [COW]: 3 }),
      createFarmPlayer('b'),
    ]);
    room.winner = 'a';
    room.dice = [DUCK, DUCK];
    room.trade = { initiatorId: 'a', targetId: 'b', locked: {}, offers: {} };
    room.players[0]!.exchangedThisTurn = true;

    initGameState(room);

    expect(room).not.toHaveProperty('winner');
    expect(room).not.toHaveProperty('dice');
    expect(room).not.toHaveProperty('trade');
    expect(room.order.toSorted()).toEqual(['a', 'b']);
    expect(room.players[0]).toEqual(createFarmPlayer('a'));
  });

  it('gives everyone a duck when the extra duck rule is on', () => {
    const room = createFarmRoom([createFarmPlayer('a')], {
      [GAME_RULES.EXTRA_DUCK]: true,
    });

    initGameState(room);

    expect(room.players[0]!.animals[DUCK]).toBe(1);
  });

  it('marks the winner and finishes the room', () => {
    const player = createFarmPlayer('a');
    const room = createFarmRoom([player]);

    markWinner(room, player);

    expect(room).toMatchObject({ state: ROOM_STATES.FINISHED, winner: 'a' });
  });
});

describe('applyExchange', () => {
  it.each<
    [string, TradableAnimals, number, TradableAnimals, number, number, number]
  >([
    ['trades up', DUCK, 7, GOAT, 0, 1, 1],
    ['trades down', COW, 1, HORSE, 0, 0, 2],
    ['swaps a goat for a small dog', GOAT, 1, SMALL_DOG, 0, 0, 1],
    ['swaps a big dog for a horse', BIG_DOG, 1, HORSE, 1, 0, 2],
  ])('%s', (_name, from, fromCount, to, toCount, fromAfter, toAfter) => {
    const player = createFarmPlayer('a', { [from]: fromCount, [to]: toCount });

    applyExchange(player, from, to);

    expect(player.animals[from]).toBe(fromAfter);
    expect(player.animals[to]).toBe(toAfter);
  });
});

describe('applyDiceResult', () => {
  function roll(
    dice: [DiceAnimals, DiceAnimals],
    animals: Partial<Record<TradableAnimals, number>>
  ) {
    const player = createFarmPlayer('a', animals);
    applyDiceResult(createFarmRoom([player]), player, dice);
    return player.animals;
  }

  it('adds one animal for each full pair', () => {
    expect(roll([DUCK, GOAT], { [DUCK]: 3, [GOAT]: 2 })).toMatchObject({
      [DUCK]: 5,
      [GOAT]: 3,
    });
  });

  it('counts a matching pair of dice together', () => {
    expect(roll([DUCK, DUCK], { [DUCK]: 3 })[DUCK]).toBe(5);
    expect(roll([PIG, PIG], {})[PIG]).toBe(1);
  });

  it('gives nothing without a pair', () => {
    expect(roll([HORSE, COW], {})).toMatchObject({ [HORSE]: 0, [COW]: 0 });
  });

  it('loses ducks and goats to the fox', () => {
    expect(roll([PIG, FOX], { [DUCK]: 4, [GOAT]: 2, [PIG]: 1 })).toMatchObject({
      [DUCK]: 0,
      [GOAT]: 0,
      [PIG]: 2,
    });
  });

  it('loses pigs and horses, but not cows, to the bear', () => {
    expect(
      roll([BEAR, DUCK], { [PIG]: 2, [HORSE]: 1, [COW]: 1, [DUCK]: 1 })
    ).toMatchObject({ [PIG]: 0, [HORSE]: 0, [COW]: 1, [DUCK]: 2 });
  });

  it('sacrifices the matching dog instead of the animals', () => {
    expect(
      roll([BEAR, FOX], {
        [DUCK]: 2,
        [PIG]: 2,
        [SMALL_DOG]: 1,
        [BIG_DOG]: 1,
      })
    ).toMatchObject({
      [DUCK]: 2,
      [PIG]: 2,
      [SMALL_DOG]: 0,
      [BIG_DOG]: 0,
    });
  });

  it('cannot breed more animals than the herd has left', () => {
    const player = createFarmPlayer('a', { [COW]: 5 });
    const other = createFarmPlayer('b', { [COW]: 2 });
    const room = createFarmRoom([player, other]);

    applyDiceResult(room, player, [DUCK, COW]);

    expect(player.animals[COW]).toBe(6);
  });
});

describe('turn order', () => {
  it('wraps to the first player', () => {
    const room = createFarmRoom([createFarmPlayer('a'), createFarmPlayer('b')]);

    setNextTurn(room);
    expect(room.turn).toBe(1);
    setNextTurn(room);
    expect(room.turn).toBe(0);
  });

  it('resets the turn when the last player leaves on their turn', () => {
    const room = createFarmRoom([createFarmPlayer('a'), createFarmPlayer('b')]);
    room.turn = 1;

    removePlayerFromOrder(room, 'b');

    expect(room).toMatchObject({ order: ['a'], turn: 0 });
  });

  // Known bug: the turn index is not shifted, so the active player is skipped.
  it.fails('keeps the active player when someone before them leaves', () => {
    const room = createFarmRoom(
      ['a', 'b', 'c'].map(id => createFarmPlayer(id))
    );
    room.turn = 1;

    removePlayerFromOrder(room, 'a');

    expect(room.order[room.turn]).toBe('b');
  });

  it('replaces the id of a reconnected player', () => {
    const room = createFarmRoom([createFarmPlayer('a'), createFarmPlayer('b')]);

    updateRoomOrderId(room, 'a', 'a2');

    expect(room.order).toEqual(['a2', 'b']);
  });

  // Known bug: the trade keeps the old id, so the player drops out of it.
  it.fails('keeps a reconnected player in their trade', () => {
    const room = createFarmRoom([createFarmPlayer('a'), createFarmPlayer('b')]);
    room.trade = { initiatorId: 'a', targetId: 'b', locked: {}, offers: {} };

    updateRoomOrderId(room, 'a', 'a2');

    expect(room.trade.initiatorId).toBe('a2');
  });
});

describe('checkPlayerAction', () => {
  it('accepts the active player', () => {
    const player = createFarmPlayer('a');
    const room = createFarmRoom([player]);

    expect(checkPlayerAction(room, 'a')).toEqual({ ok: true, room, player });
  });

  it('explains why an action is rejected', () => {
    const room = createFarmRoom([createFarmPlayer('a'), createFarmPlayer('b')]);
    const idle = { ...room, state: ROOM_STATES.IDLE };
    const abandoned = { ...room, players: [] };

    expect(checkPlayerAction(null, 'a')).toMatchObject({
      error: ERROR.ROOM_NOT_FOUND,
    });
    expect(checkPlayerAction(idle, 'a')).toMatchObject({
      error: ERROR.GAME_NOT_RUNNING,
    });
    expect(checkPlayerAction(room, 'b')).toMatchObject({
      error: ERROR.NOT_YOUR_TURN,
    });
    expect(checkPlayerAction(abandoned, 'a')).toMatchObject({
      error: ERROR.PLAYER_NOT_FOUND,
    });
  });
});

describe('applyTrade', () => {
  it('moves both offers and closes the trade', () => {
    const a = createFarmPlayer('a', { [DUCK]: 5 });
    const b = createFarmPlayer('b', { [GOAT]: 2 });
    const room = createFarmRoom([a, b]);
    room.trade = {
      initiatorId: 'a',
      targetId: 'b',
      locked: {},
      offers: { a: { [DUCK]: 4 }, b: { [GOAT]: 1 } },
    };

    applyTrade(room);

    expect(a.animals).toMatchObject({ [DUCK]: 1, [GOAT]: 1 });
    expect(b.animals).toMatchObject({ [DUCK]: 4, [GOAT]: 1 });
    expect(room).not.toHaveProperty('trade');
  });

  it('does nothing without a trade or when a trader is gone', () => {
    const a = createFarmPlayer('a', { [DUCK]: 1 });
    const room = createFarmRoom([a]);

    applyTrade(room);
    room.trade = {
      initiatorId: 'a',
      targetId: 'gone',
      locked: {},
      offers: { a: { [DUCK]: 1 } },
    };
    applyTrade(room);

    expect(a.animals[DUCK]).toBe(1);
  });
});
