import type { GameState, Level, Rectangle } from '../../types/index.js';

import { isRectanglePlayable, isSolved, rectanglesOverlap } from './rules.js';

export function createGameState(
  levels: Level[],
  trackProgress = true
): GameState {
  const first = levels[0];
  if (!first) throw new Error('At least one level is required.');
  return {
    levels,
    trackProgress,
    progress: {
      completed: new Set(),
      unlocked: new Set(trackProgress ? [first.id] : []),
    },
    currentLevelId: null,
    rectangles: [],
    status: 'idle',
  };
}

export function getCurrentLevel(state: GameState): Level | null {
  return state.levels.find(level => level.id === state.currentLevelId) ?? null;
}

export function getPreviousLevel(state: GameState): Level | null {
  if (!state.trackProgress) return null;
  const index = state.levels.findIndex(
    level => level.id === state.currentLevelId
  );
  return index <= 0 ? null : (state.levels[index - 1] ?? null);
}

export function getNextLevel(state: GameState): Level | null {
  if (!state.trackProgress) return null;
  const index = state.levels.findIndex(
    level => level.id === state.currentLevelId
  );
  return index < 0 ? null : (state.levels[index + 1] ?? null);
}

export function openLevel(state: GameState, id: string): boolean {
  if (
    (state.trackProgress && !state.progress.unlocked.has(id)) ||
    !state.levels.some(level => level.id === id)
  ) {
    return false;
  }
  state.currentLevelId = id;
  resetLevel(state);
  return true;
}

export function resetLevel(state: GameState): void {
  if (!getCurrentLevel(state)) return;
  state.rectangles = [];
  state.status = 'playing';
}

export function placeRectangle(
  state: GameState,
  rectangle: Rectangle
): boolean {
  const level = getCurrentLevel(state);
  if (
    !level ||
    state.status !== 'playing' ||
    !isRectanglePlayable(level, rectangle)
  ) {
    return false;
  }
  const kept = state.rectangles.filter(
    existing => !rectanglesOverlap(existing, rectangle)
  );
  const deselect =
    rectangle.top === rectangle.bottom &&
    rectangle.left === rectangle.right &&
    kept.length < state.rectangles.length;
  state.rectangles = deselect ? kept : [...kept, { ...rectangle }];
  if (!deselect && isSolved(level, state.rectangles)) {
    state.status = 'won';
    if (state.trackProgress) {
      state.progress.completed.add(level.id);
      const next = getNextLevel(state);
      if (next) state.progress.unlocked.add(next.id);
    }
  }
  return true;
}
