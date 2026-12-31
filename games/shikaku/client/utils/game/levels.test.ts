import { expect, it } from 'vitest';

import { hasSolution } from '../editor/solver.js';

import { levels } from './levels.js';

it.each(levels.map(level => [level.name, level] as const))(
  'built-in level %s has a solution',
  (_name, level) => {
    expect(hasSolution(level)).toBe(true);
  }
);
