import { useEffect, useState } from 'react';

import { GAME_WIN_EVENT } from '@game/client-core/constants';
import { useSnackbar } from '@game/client-core/hooks';

import type { GameState, Level, Rectangle } from '../types/index.js';
import { levels } from '../utils/game/levels.js';
import {
  clearProgress,
  loadProgress,
  saveProgress,
} from '../utils/game/progress.js';
import {
  createGameState,
  getCurrentLevel,
  getNextLevel,
  getPreviousLevel,
  openLevel,
  placeRectangle,
  resetLevel,
} from '../utils/game/state.js';

import { useGameboardRoute } from './useGameboardRoute.js';
import { useShikakuTranslation } from './useShikakuTranslation.js';

function snapshot(state: GameState): GameState {
  return {
    ...state,
    rectangles: [...state.rectangles],
    progress: {
      completed: new Set(state.progress.completed),
      unlocked: new Set(state.progress.unlocked),
    },
  };
}

function createProgressionState() {
  const state = createGameState(levels);
  try {
    state.progress = loadProgress(levels, state.progress);
    return { state, unavailable: false };
  } catch (error) {
    console.error('Could not load saved progress.', error);
    return { state, unavailable: true };
  }
}

export function useGameboardState({
  customLevels,
  customLevelsUnavailable,
  confirm,
}: {
  customLevels: Level[];
  customLevelsUnavailable: boolean;
  confirm: (
    title: string,
    message: string,
    confirmLabel: string,
    onConfirm: () => void
  ) => void;
}) {
  const { showSnackbar } = useSnackbar();
  const t = useShikakuTranslation();
  const [progressionData] = useState(createProgressionState);
  const [progressionState, setProgressionState] = useState(
    progressionData.state
  );
  const [activeState, setActiveState] = useState(progressionState);
  const [preview, setPreview] = useState<Rectangle | null>(null);

  useEffect(() => {
    const errors = [
      customLevelsUnavailable ? t.loadError : '',
      progressionData.unavailable ? t.progressLoadError : '',
    ].filter(Boolean);
    if (errors.length) showSnackbar(errors.join(' '));
  }, [
    customLevelsUnavailable,
    progressionData.unavailable,
    showSnackbar,
    t.loadError,
    t.progressLoadError,
  ]);

  const routing = useGameboardRoute(
    customLevels,
    progressionState.progress.unlocked
  );
  const { activeRoute, editingLevel, playableLevel } = routing;

  useEffect(() => {
    setPreview(null);
    if (!playableLevel && activeState.currentLevelId !== null) {
      setActiveState(current => ({
        ...current,
        currentLevelId: null,
        status: 'idle',
      }));
      return;
    }
    if (!playableLevel || activeState.currentLevelId === playableLevel.id)
      return;
    const target = customLevels.includes(playableLevel)
      ? createGameState(customLevels, false)
      : snapshot(progressionState);
    if (openLevel(target, playableLevel.id)) {
      setActiveState(target);
    }
  }, [
    playableLevel,
    activeState.currentLevelId,
    customLevels,
    progressionState,
  ]);

  useEffect(() => {
    const headingId =
      activeRoute === 'editor'
        ? 'editor-heading'
        : activeRoute === 'game'
          ? 'board-heading'
          : 'levels-heading';
    document.getElementById(headingId)?.focus();
  }, [activeRoute, activeState.currentLevelId, editingLevel]);

  function updateActiveState(next: GameState) {
    const updated = snapshot(next);
    setActiveState(updated);
    if (next.trackProgress) setProgressionState(updated);
  }

  function commitRectangle(rectangle: Rectangle) {
    if (!placeRectangle(activeState, rectangle)) return;
    updateActiveState(activeState);
    if (activeState.status !== 'won') return;
    window.dispatchEvent(new CustomEvent(GAME_WIN_EVENT));
    if (activeState.trackProgress) {
      try {
        saveProgress(activeState.progress);
      } catch (error) {
        console.error('Could not save progress.', error);
        showSnackbar(t.progressError);
      }
    }
  }

  function replay() {
    resetLevel(activeState);
    updateActiveState(activeState);
    setPreview(null);
  }

  function resetProgress() {
    confirm(t.reset, t.resetMessage, t.reset, () => {
      try {
        clearProgress();
        const next = createGameState(levels);
        setProgressionState(next);
        setActiveState(next);
        showSnackbar(t.resetDone);
      } catch (error) {
        console.error('Could not reset saved progress.', error);
        showSnackbar(t.resetError);
      }
    });
  }

  const currentLevel = getCurrentLevel(activeState);
  return {
    routing,
    activeState,
    commitRectangle,
    currentLevel,
    currentSolved:
      !!currentLevel && activeState.progress.completed.has(currentLevel.id),
    nextLevel: getNextLevel(activeState),
    preview,
    previousLevel: getPreviousLevel(activeState),
    progression: progressionState.progress,
    replay,
    resetProgress,
    setPreview,
  };
}
