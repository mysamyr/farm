import { describe, expect, it, vi } from 'vitest';

import {
  createFarmPlayer,
  createFarmRoom,
} from '../../../test/farm-fixtures.js';
import { ANIMALS, GAME_RULES, type TradeOffer } from '../shared/index.js';

import { BLUE_DICE, ORANGE_DICE } from './constants.js';
import {
  areLimitedCards,
  checkWinner,
  getAddedAnimalsCount,
  isEnoughCardsToExchange,
  isExchangeForbidden,
  rollDice,
  validateTradeOffer,
} from './helpers.js';

const { DUCK, GOAT, PIG, HORSE, COW, SMALL_DOG, FOX, BEAR } = ANIMALS;

describe('rollDice', () => {
  it('covers the first and last face of both dice', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(rollDice()).toEqual([BEAR, FOX]);

    random.mockReturnValue(0.9999);
    expect(rollDice()).toEqual([HORSE, COW]);
  });

  it('uses twelve-sided dice', () => {
    expect(BLUE_DICE).toHaveLength(12);
    expect(ORANGE_DICE).toHaveLength(12);
  });
});

describe('checkWinner', () => {
  const complete = { [DUCK]: 1, [GOAT]: 1, [PIG]: 1, [HORSE]: 1, [COW]: 1 };

  it('requires one of every farm animal, but no dogs', () => {
    expect(checkWinner(createFarmPlayer('a', complete))).toBe(true);
    expect(checkWinner(createFarmPlayer('a', { ...complete, [COW]: 0 }))).toBe(
      false
    );
  });
});

describe('exchange limits', () => {
  it('requires enough animals to cover the price', () => {
    const player = createFarmPlayer('a', { [DUCK]: 6 });

    expect(isEnoughCardsToExchange(player, DUCK, GOAT)).toBe(true);
    expect(isEnoughCardsToExchange(player, DUCK, PIG)).toBe(false);
    expect(isEnoughCardsToExchange(player, DUCK, DUCK)).toBe(false);
  });

  it('caps new animals at what the herd has left', () => {
    const { players, rules } = createFarmRoom([
      createFarmPlayer('a', { [SMALL_DOG]: 1 }),
      createFarmPlayer('b', { [SMALL_DOG]: 2 }),
    ]);

    expect(getAddedAnimalsCount(players, rules, SMALL_DOG, 1)).toBe(1);
    expect(getAddedAnimalsCount(players, rules, SMALL_DOG, 3)).toBe(1);
    expect(
      getAddedAnimalsCount(
        players,
        { ...rules, [GAME_RULES.UNLIMITED_CARDS]: true },
        SMALL_DOG,
        3
      )
    ).toBe(3);
  });

  it('rejects an exchange the herd cannot pay in full', () => {
    const room = createFarmRoom([
      createFarmPlayer('a', { [COW]: 1 }),
      createFarmPlayer('b', { [HORSE]: 11 }),
    ]);

    expect(areLimitedCards(room, COW, HORSE)).toBe(true);
    room.players[1]!.animals[HORSE] = 10;
    expect(areLimitedCards(room, COW, HORSE)).toBe(false);
  });

  it('forbids a second exchange only under the one exchange rule', () => {
    const player = createFarmPlayer('a');
    const free = createFarmRoom([player]);
    const strict = createFarmRoom([player], {
      [GAME_RULES.ONE_EXCHANGE]: true,
    });

    expect(isExchangeForbidden(strict, player)).toBe(false);
    player.exchangedThisTurn = true;
    expect(isExchangeForbidden(strict, player)).toBe(true);
    expect(isExchangeForbidden(free, player)).toBe(false);
  });
});

describe('validateTradeOffer', () => {
  const player = createFarmPlayer('a', { [DUCK]: 2 });

  it('accepts only what the player owns', () => {
    expect(validateTradeOffer(player, {})).toBe(true);
    expect(validateTradeOffer(player, { [DUCK]: 2 })).toBe(true);
    expect(validateTradeOffer(player, { [DUCK]: 3 })).toBe(false);
    expect(validateTradeOffer(player, { [DUCK]: -1 })).toBe(false);
  });

  // Known bug: offers come from the client, but their type is not checked.
  it.fails('rejects fractions', () => {
    expect(validateTradeOffer(player, { [DUCK]: 0.5 })).toBe(false);
  });

  // Known bug: "1" passes, and adding it turns the receiver's count into text.
  it.fails('rejects numeric strings', () => {
    const offer = { [DUCK]: '1' } as unknown as TradeOffer;
    expect(validateTradeOffer(player, offer)).toBe(false);
  });
});
