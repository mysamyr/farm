import { describe, expect, it } from 'vitest';

import { decodeCustomLevel } from './level-codec.js';
import { hasSolution } from './solver.js';

const decode = decodeCustomLevel;

describe('hasSolution', () => {
  it.each([
    ['one rectangle', 'A|3,2|0,0-6', true],
    ['blocked cells', 'A|2,2|0,0-2;0,1-0;1,1-1', true],
    ['clues that need backtracking', 'A|3,3|0,0-3;1,0-2;2,2-4', true],
    ['a sum that does not match the board', 'A|2,2|0,0-3', false],
    ['a clue that fits no rectangle', 'A|2,2|0,0-3;1,1-1', false],
    ['a clue boxed in by others', 'A|3,1|0,0-1;0,1-2;0,2-0', false],
    ['a fully blocked board', 'A|1,1|0,0-0', false],
    ['no clues', 'A|2,2|', false],
  ])('%s', (_name, encoded, expected) => {
    expect(hasSolution(decode(encoded))).toBe(expected);
  });
});
