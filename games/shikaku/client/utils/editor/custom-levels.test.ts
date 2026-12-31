import { describe, expect, it } from 'vitest';

import type { Level } from '../../types/index.js';

import {
  createCustomLevel,
  customLevelId,
  loadCustomLevels,
  resizeCustomLevel,
  saveCustomLevels,
  validateCustomLevel,
} from './custom-levels.js';
import { decodeCustomLevel, encodeLevel } from './level-codec.js';
import { createLevel } from './level-factory.js';

const decode = decodeCustomLevel;

describe('custom levels', () => {
  const named = (name: string): Level => ({
    ...decode(`${name}|2,1|0,0-2`),
    id: customLevelId(name),
  });

  it('starts from an empty 5 by 5 board', () => {
    const level = createCustomLevel();

    expect(level.cells).toHaveLength(25);
    expect(level.cells.every(({ clue, blocked }) => !clue && !blocked)).toBe(
      true
    );
  });

  it('keeps the cells that still fit after a resize', () => {
    const level = decode('A|2,2|0,1-2;1,0-0');

    expect(encodeLevel(resizeCustomLevel(level, 3, 3))).toBe(
      'A|3,3|0,1-2;1,0-0'
    );
    expect(encodeLevel(resizeCustomLevel(level, 1, 2))).toBe('A|1,2|1,0-0');
  });

  it.each<[string, Level, ReturnType<typeof validateCustomLevel>]>([
    ['a valid level', named('New'), null],
    ['a blank name', { ...named('New'), name: ' ' }, 'name'],
    ['a separator in the name', { ...named('New'), name: 'a|b' }, 'separator'],
    ['a name that differs only by case', named('TAKEN'), 'duplicate'],
    ['a board that is too wide', createLevel('', 'New', 21, 1), 'size'],
    ['a clue above the area', decode('New|2,1|0,0-3'), 'clues'],
    ['missing cells', { ...named('New'), cells: [] }, 'clues'],
  ])('checks %s', (_name, level, expected) => {
    expect(validateCustomLevel(level, [named('Taken')], null)).toBe(expected);
  });

  it('lets a level keep its own name', () => {
    const taken = named('Taken');

    expect(validateCustomLevel(taken, [taken], taken.id)).toBeNull();
  });

  it('survives a reload', () => {
    expect(loadCustomLevels()).toEqual([]);
    saveCustomLevels([named('One'), named('Two')]);
    expect(loadCustomLevels()).toEqual([named('One'), named('Two')]);
  });

  it.each(['{', '{}', '[1]', '["bad"]', '["A|1,1|","a|1,1|"]'])(
    'refuses the corrupted storage %s',
    stored => {
      localStorage.setItem('shikaku.custom-levels.v1', stored);
      expect(() => loadCustomLevels()).toThrow();
    }
  );
});
