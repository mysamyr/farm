import { expect, it } from 'vitest';

import { levels } from './levels.js';
import { clearProgress, loadProgress, saveProgress } from './progress.js';

const initial = () => ({
  completed: new Set<string>(),
  unlocked: new Set(['1']),
});

const store = (value: unknown) =>
  localStorage.setItem('shikaku.progress.v1', JSON.stringify(value));

it('restores saved progress until it is cleared', () => {
  const progress = { completed: new Set(['1']), unlocked: new Set(['1', '2']) };

  saveProgress(progress);
  expect(loadProgress(levels, initial())).toEqual(progress);

  clearProgress();
  expect(loadProgress(levels, initial())).toEqual(initial());
});

it('drops unknown levels and unlocks what follows a completed one', () => {
  store({ completed: ['3', 'removed'], unlocked: ['removed'] });

  expect(loadProgress(levels, initial())).toEqual({
    completed: new Set(['3']),
    unlocked: new Set(['1', '3', '4']),
  });
});

it.each([null, [], { completed: [] }, { completed: [1], unlocked: [] }])(
  'rejects the malformed value %j',
  value => {
    store(value);
    expect(() => loadProgress(levels, initial())).toThrow('invalid format');
  }
);
