import { describe, expect, it } from 'vitest';

import { decodeCustomLevel, encodeLevel } from './level-codec.js';

const decode = decodeCustomLevel;

describe('level codec', () => {
  it('round-trips clues and blocked cells', () => {
    const encoded = 'Maze|3,2|0,0-2;0,2-0;1,1-3';
    const level = decode(encoded);

    expect(level).toMatchObject({ id: 'Maze', width: 3, height: 2 });
    expect(level.cells[2]).toEqual({
      row: 0,
      col: 2,
      clue: null,
      blocked: true,
    });
    expect(level.cells[4]).toMatchObject({ row: 1, col: 1, clue: 3 });
    expect(encodeLevel(level)).toBe(encoded);
  });

  it('accepts a board without clues', () => {
    expect(encodeLevel(decode('Empty|2,2|'))).toBe('Empty|2,2|');
  });

  it.each([
    ['Name|3,3', 'level string'],
    ['|3,3|', 'level string'],
    ['Name|3,3||', 'level string'],
    ['Name|0,3|', 'dimensions'],
    ['Name|3,1.5|', 'dimensions'],
    ['Name|3,3,3|', 'dimensions'],
    ['Name|3,3|0,0', 'level clue'],
    ['Name|3,3|3,0-1', 'out of bounds'],
    ['Name|3,3|0,0-1;0,0-2', 'Duplicate'],
  ])('rejects %j', (encoded, message) => {
    expect(() => decode(encoded)).toThrow(message);
  });
});
