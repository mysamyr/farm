import { describe, expect, it } from 'vitest';

import type { Rectangle } from '../../types/index.js';
import { createLevel } from '../editor/level-factory.js';

import {
  isRectanglePlayable,
  isRectangleValid,
  isSolved,
  rectangleBetween,
  rectanglesOverlap,
} from './rules.js';

const rect = (
  top: number,
  left: number,
  bottom: number,
  right: number
): Rectangle => ({ top, left, bottom, right });

/**
 * 2 . .
 * . 3 #
 */
const values: Record<string, number> = { '0,0': 2, '1,1': 3, '1,2': 0 };
const level = createLevel(
  'test',
  'Test',
  3,
  2,
  (row, col) => values[`${row},${col}`]
);

it('spans a rectangle between two corners in any direction', () => {
  expect(rectangleBetween({ row: 2, col: 0 }, { row: 0, col: 3 })).toEqual(
    rect(0, 0, 2, 3)
  );
});

it('detects shared cells, but not touching edges', () => {
  expect(rectanglesOverlap(rect(0, 0, 1, 1), rect(1, 1, 2, 2))).toBe(true);
  expect(rectanglesOverlap(rect(0, 0, 1, 1), rect(0, 2, 1, 3))).toBe(false);
});

describe('isRectanglePlayable', () => {
  it.each<[string, Rectangle, boolean]>([
    ['inside the board', rect(0, 0, 1, 1), true],
    ['over a blocked cell', rect(0, 1, 1, 2), false],
    ['outside the board', rect(0, 0, 2, 0), false],
    ['with negative corners', rect(-1, 0, 0, 0), false],
    ['turned inside out', rect(1, 0, 0, 0), false],
    ['with fractions', rect(0, 0, 0.5, 0), false],
  ])('%s', (_name, rectangle, expected) => {
    expect(isRectanglePlayable(level, rectangle)).toBe(expected);
  });
});

it('needs exactly one clue equal to the area', () => {
  expect(isRectangleValid(level, rect(0, 0, 1, 0))).toBe(true);
  expect(isRectangleValid(level, rect(0, 0, 0, 0))).toBe(false);
  expect(isRectangleValid(level, rect(0, 1, 0, 2))).toBe(false);
  expect(isRectangleValid(level, rect(0, 0, 1, 1))).toBe(false);
});

it('is solved when valid rectangles cover every playable cell once', () => {
  const solvable = createLevel('s', 'S', 2, 2, (_row, col) =>
    col === 0 ? 2 : null
  );
  const solution = [rect(0, 0, 0, 1), rect(1, 0, 1, 1)];

  expect(isSolved(solvable, solution)).toBe(true);
  expect(isSolved(solvable, solution.slice(1))).toBe(false);
  expect(isSolved(solvable, [...solution, solution[0]!])).toBe(false);
  expect(isSolved(solvable, [rect(0, 0, 1, 1)])).toBe(false);
});
