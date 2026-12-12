import type { Level, Progress } from '../../../types/index.js';

const STORAGE_KEY = 'shikaku.progress.v1';

interface StoredProgress {
  completed: string[];
  unlocked: string[];
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string');
}

function isStoredProgress(value: unknown): value is StoredProgress {
  return (
    typeof value === 'object' &&
    value !== null &&
    'completed' in value &&
    isStringArray(value.completed) &&
    'unlocked' in value &&
    isStringArray(value.unlocked)
  );
}

export function loadProgress(levels: Level[], initial: Progress): Progress {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === null) return initial;
  const value: unknown = JSON.parse(stored);
  if (!isStoredProgress(value)) {
    throw new Error('Saved progress has an invalid format.');
  }
  const knownIds = new Set(levels.map(level => level.id));
  const completed = new Set(value.completed.filter(id => knownIds.has(id)));
  const unlocked = new Set([
    ...initial.unlocked,
    ...value.unlocked.filter(id => knownIds.has(id)),
  ]);
  levels.forEach((level, index) => {
    if (!completed.has(level.id)) return;
    unlocked.add(level.id);
    const next = levels[index + 1];
    if (next) unlocked.add(next.id);
  });
  return { completed, unlocked };
}

export function saveProgress({ completed, unlocked }: Progress): void {
  const stored: StoredProgress = {
    completed: [...completed],
    unlocked: [...unlocked],
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
}

export function clearProgress(): void {
  localStorage.removeItem(STORAGE_KEY);
}
