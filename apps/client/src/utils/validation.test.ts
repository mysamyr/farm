import { describe, expect, it } from 'vitest';

import { graphemeLength, isValidRoomName, isValidUsername } from './index.js';

describe('validation', () => {
  it('counts emoji as one character', () => {
    expect(graphemeLength('🐷🐷')).toBe(2);
  });

  it.each([
    [' a ', false],
    ['ab', true],
    ['🐷'.repeat(16), true],
    ['a'.repeat(17), false],
  ])('checks the username %j', (name, valid) => {
    expect(isValidUsername(name)).toBe(valid);
  });

  it.each([
    ['ab  ', false],
    ['abc', true],
    ['a'.repeat(26), false],
  ])('checks the room name %j', (name, valid) => {
    expect(isValidRoomName(name)).toBe(valid);
  });
});
