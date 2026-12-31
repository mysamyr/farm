import { describe, expect, it } from 'vitest';

import {
  createFarmPlayer,
  createFarmRoom,
} from '../../../../test/farm-fixtures.js';
import { ANIMALS } from '../../shared/index.js';

import {
  canExchange,
  getCurrentPlayerTurnId,
  getDiceIcon,
  isWildAnimal,
} from './index.js';

describe('utils', () => {
  it('finds whose turn it is', () => {
    const room = createFarmRoom([createFarmPlayer('a'), createFarmPlayer('b')]);
    room.turn = 1;

    expect(getCurrentPlayerTurnId(room)).toBe('b');
  });

  it('describes the dice', () => {
    expect(getDiceIcon()).toBe('🎲');
    expect(getDiceIcon(ANIMALS.FOX)).toBe('🦊');
    expect(isWildAnimal()).toBe(false);
    expect(isWildAnimal(ANIMALS.BEAR)).toBe(true);
    expect(isWildAnimal(ANIMALS.DUCK)).toBe(false);
  });

  it('checks the price of an exchange', () => {
    const { animals } = createFarmPlayer('a', { [ANIMALS.DUCK]: 6 });

    expect(canExchange(animals, ANIMALS.DUCK, 6)).toBe(true);
    expect(canExchange(animals, ANIMALS.DUCK, 7)).toBe(false);
  });
});
