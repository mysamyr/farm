import { beforeEach, describe, expect, it } from 'vitest';

import type { GameState, Level } from '../../types/index.js';
import { createLevel } from '../editor/level-factory.js';

import {
  createGameState,
  getCurrentLevel,
  getNextLevel,
  getPreviousLevel,
  openLevel,
  placeRectangle,
  resetLevel,
} from './state.js';

/** Two rows of two cells, each solved by one horizontal rectangle. */
const twoRows = (id: string): Level =>
  createLevel(id, id, 2, 2, (_row, col) => (col === 0 ? 2 : null));

const topRow = { top: 0, left: 0, bottom: 0, right: 1 };
const bottomRow = { top: 1, left: 0, bottom: 1, right: 1 };

let state: GameState;

beforeEach(() => {
  state = createGameState([twoRows('1'), twoRows('2')]);
  openLevel(state, '1');
});

it('needs at least one level', () => {
  expect(() => createGameState([])).toThrow('At least one level');
});

describe('opening levels', () => {
  it('refuses locked and unknown levels', () => {
    expect(openLevel(state, '2')).toBe(false);
    state.progress.unlocked.add('9');
    expect(openLevel(state, '9')).toBe(false);
    expect(getCurrentLevel(state)?.id).toBe('1');
  });

  it('has no locks or adjacent levels without progress tracking', () => {
    const free = createGameState([twoRows('1'), twoRows('2')], false);

    expect(openLevel(free, '2')).toBe(true);
    expect(getPreviousLevel(free)).toBeNull();
    expect(getNextLevel(free)).toBeNull();
    openLevel(free, '1');
    expect(getPreviousLevel(free)).toBeNull();
    expect(getNextLevel(free)).toBeNull();
  });

  it('points to the previous and next levels in order', () => {
    expect(getPreviousLevel(state)).toBeNull();
    expect(getNextLevel(state)?.id).toBe('2');

    openLevel(state, '1');
    state.progress.unlocked.add('2');
    openLevel(state, '2');

    expect(getPreviousLevel(state)?.id).toBe('1');
    expect(getNextLevel(state)).toBeNull();
  });
});

describe('placing rectangles', () => {
  it('wins and unlocks the next level once solved', () => {
    expect(placeRectangle(state, topRow)).toBe(true);
    expect(state.status).toBe('playing');
    placeRectangle(state, bottomRow);

    expect(state.status).toBe('won');
    expect([...state.progress.completed]).toEqual(['1']);
    expect([...state.progress.unlocked]).toEqual(['1', '2']);
    expect(getNextLevel(state)?.id).toBe('2');
    expect(placeRectangle(state, topRow)).toBe(false);
  });

  it('replaces the rectangles it overlaps', () => {
    const column = { top: 0, left: 0, bottom: 1, right: 0 };
    placeRectangle(state, topRow);

    placeRectangle(state, column);

    expect(state.rectangles).toEqual([column]);
  });

  it('removes a rectangle when one of its cells is clicked', () => {
    const cell = { top: 0, left: 1, bottom: 0, right: 1 };
    placeRectangle(state, topRow);

    placeRectangle(state, cell);
    expect(state.rectangles).toEqual([]);
    placeRectangle(state, cell);
    expect(state.rectangles).toEqual([cell]);
  });

  it('ignores rectangles outside the board and before a level is open', () => {
    expect(placeRectangle(state, { ...topRow, right: 2 })).toBe(false);
    expect(placeRectangle(createGameState([twoRows('1')]), topRow)).toBe(false);
  });

  it('starts over on reset', () => {
    placeRectangle(state, topRow);
    placeRectangle(state, bottomRow);

    resetLevel(state);

    expect(state).toMatchObject({ rectangles: [], status: 'playing' });
    expect(state.progress.completed.has('1')).toBe(true);
  });
});
