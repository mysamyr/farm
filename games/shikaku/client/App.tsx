import { type ReactNode, useEffect, useRef, useState } from 'react';

import { ConfirmationModal } from '@game/client-core/components';
import {
  useModal,
  useSinglePlayerStatistics,
  useSnackbar,
} from '@game/client-core/hooks';
import { GamePlayRouter, useGamePlayRouter } from '@game/client-core/routing';
import { uuid } from '@game/shared/utils';

import styles from './App.module.css';
import { GameDialogs } from './features/dialogs/GameDialogs.js';
import {
  loadCustomLevels,
  saveCustomLevels,
} from './features/editor/model/custom-levels.js';
import { levels } from './features/game/model/levels.js';
import {
  clearProgress,
  loadProgress,
  saveProgress,
} from './features/game/model/progress.js';
import {
  createGameState,
  getCurrentLevel,
  getNextLevel,
  openLevel,
  placeRectangle,
  resetLevel,
} from './features/game/model/state.js';
import { useShikakuTranslation } from './i18n/index.js';
import { EditorPage } from './pages/Editor/index.js';
import { GamePage } from './pages/Game/index.js';
import { LevelsPage } from './pages/Levels/index.js';
import type { GameState, Level, Rectangle } from './types/index.js';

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

// Custom names may contain characters the scoped router does not allow.
function routeId(level: Level): string {
  return level.id.startsWith('custom:')
    ? `custom-${Array.from(level.id, char => char.codePointAt(0)!.toString(16)).join('-')}`
    : level.id;
}

export function App() {
  const { route, navigate, replace, exitToHub } = useGamePlayRouter();
  const { showModal } = useModal();
  const { showSnackbar } = useSnackbar();
  const reportResult = useSinglePlayerStatistics();
  const t = useShikakuTranslation();
  const [progressionData] = useState(createProgressionState);
  const [progressionState, setProgressionState] = useState(
    progressionData.state
  );
  const [activeState, setActiveState] = useState(progressionState);
  const [customLevelData] = useState(() => {
    try {
      return { levels: loadCustomLevels(), unavailable: false };
    } catch (error) {
      console.error('Could not load custom levels.', error);
      return { levels: [] as Level[], unavailable: true };
    }
  });
  const [customLevels, setCustomLevels] = useState(customLevelData.levels);
  const [preview, setPreview] = useState<Rectangle | null>(null);
  const attempt = useRef({ sessionId: uuid(), startedAt: Date.now() });
  const requestedLevel = [...levels, ...customLevels].find(
    level => route === `game/${routeId(level)}`
  );
  const editingLevel = customLevels.find(
    level => route === `editor/${routeId(level)}`
  );
  const playable =
    !!requestedLevel &&
    (customLevels.includes(requestedLevel) ||
      progressionState.progress.unlocked.has(requestedLevel.id));
  const activeRoute =
    route === 'editor' || editingLevel || playable
      ? (route ?? 'levels')
      : 'levels';

  useEffect(() => {
    const errors = [
      customLevelData.unavailable ? t.loadError : '',
      progressionData.unavailable ? t.progressLoadError : '',
    ].filter(Boolean);
    if (errors.length) showSnackbar(errors.join(' '));
  }, [
    customLevelData.unavailable,
    progressionData.unavailable,
    showSnackbar,
    t.loadError,
    t.progressLoadError,
  ]);

  useEffect(() => {
    if (route?.startsWith('game/') && !playable) showSnackbar(t.invalidLevel);
  }, [route, playable, showSnackbar, t.invalidLevel]);

  useEffect(() => {
    setPreview(null);
    if (!requestedLevel && activeState.currentLevelId !== null) {
      setActiveState(current => ({
        ...current,
        currentLevelId: null,
        status: 'idle',
      }));
      return;
    }
    if (
      !requestedLevel ||
      !playable ||
      activeState.currentLevelId === requestedLevel.id
    )
      return;
    const target = customLevels.includes(requestedLevel)
      ? createGameState(customLevels, false)
      : snapshot(progressionState);
    if (openLevel(target, requestedLevel.id)) {
      attempt.current = { sessionId: uuid(), startedAt: Date.now() };
      setActiveState(target);
    }
  }, [
    route,
    requestedLevel,
    playable,
    activeState.currentLevelId,
    customLevels,
    progressionState,
  ]);

  useEffect(() => {
    const headingId = activeRoute?.startsWith('editor')
      ? 'editor-heading'
      : activeRoute?.startsWith('game')
        ? 'board-heading'
        : 'levels-heading';
    document.getElementById(headingId)?.focus();
  }, [activeRoute, activeState.currentLevelId]);

  function showLevels() {
    setPreview(null);
    navigate('levels');
  }

  function saveLevel(level: Level, editingId: string | null): string | null {
    const next = customLevels.some(candidate => candidate.id === editingId)
      ? customLevels.map(candidate =>
          candidate.id === editingId ? level : candidate
        )
      : [...customLevels, level];
    try {
      saveCustomLevels(next);
    } catch (error) {
      console.error('Could not save custom levels.', error);
      showSnackbar(t.saveError);
      return t.saveError;
    }
    setCustomLevels(next);
    showLevels();
    return null;
  }

  function confirm(
    title: string,
    message: string,
    confirmLabel: string,
    onConfirm: () => void
  ) {
    showModal({
      component: ConfirmationModal,
      props: { title, message, confirmLabel, cancelLabel: t.cancel, onConfirm },
    });
  }

  function deleteLevel(level: Level) {
    confirm(t.deleteTitle, t.deleteMessage(level.name), t.delete, () => {
      const next = customLevels.filter(candidate => candidate.id !== level.id);
      try {
        saveCustomLevels(next);
        setCustomLevels(next);
      } catch (error) {
        console.error('Could not delete custom level.', error);
        showSnackbar(t.deleteError);
      }
    });
  }

  function updateActiveState(next: GameState) {
    const updated = snapshot(next);
    setActiveState(updated);
    if (next.trackProgress) setProgressionState(updated);
  }

  function commitRectangle(rectangle: Rectangle) {
    if (!placeRectangle(activeState, rectangle)) return;
    updateActiveState(activeState);
    if (activeState.status !== 'won') return;
    if (activeState.trackProgress) {
      try {
        saveProgress(activeState.progress);
      } catch (error) {
        console.error('Could not save progress.', error);
        showSnackbar(t.progressError);
      }
    }
    reportResult({
      sessionId: attempt.current.sessionId,
      winner: true,
      durationMs: Date.now() - attempt.current.startedAt,
    });
  }

  function replay() {
    resetLevel(activeState);
    updateActiveState(activeState);
    setPreview(null);
    attempt.current = { sessionId: uuid(), startedAt: Date.now() };
  }

  function resetProgress() {
    confirm(t.reset, t.resetMessage, t.reset, () => {
      try {
        clearProgress();
        const next = createGameState(levels);
        setProgressionState(next);
        setActiveState(next);
        replace('levels');
        showSnackbar(t.resetDone);
      } catch (error) {
        console.error('Could not reset saved progress.', error);
        showSnackbar(t.resetError);
      }
    });
  }

  const currentLevel = getCurrentLevel(activeState);
  const nextLevel = getNextLevel(activeState);

  let screen: ReactNode = (
    <LevelsPage
      levels={levels}
      progress={progressionState.progress}
      customLevels={customLevels}
      customLevelsUnavailable={customLevelData.unavailable}
      onPlay={id => {
        const level = [...levels, ...customLevels].find(
          candidate => candidate.id === id
        );
        if (level) navigate(`game/${routeId(level)}`);
      }}
      onCreate={() => navigate('editor')}
      onEdit={level => navigate(`editor/${routeId(level)}`)}
      onDelete={deleteLevel}
      onExit={exitToHub}
      onResetProgress={resetProgress}
    />
  );
  if (activeRoute.startsWith('editor')) {
    screen = (
      <EditorPage
        key={editingLevel?.id ?? 'new'}
        level={editingLevel ?? null}
        levels={customLevels}
        onSave={saveLevel}
        onCancel={showLevels}
      />
    );
  } else if (activeRoute.startsWith('game/')) {
    screen =
      currentLevel?.id === requestedLevel?.id && currentLevel ? (
        <GamePage
          state={activeState}
          level={currentLevel}
          preview={preview}
          onPreview={setPreview}
          onCommit={commitRectangle}
          onBack={showLevels}
          onReset={replay}
          />
      ) : null;
  }

  return (
    <div className={styles.root}>
      <GamePlayRouter
        activeRoute={activeRoute}
        routes={{ [activeRoute]: screen }}
      />
      <GameDialogs
        won={
          !!playable &&
          activeState.currentLevelId === requestedLevel?.id &&
          activeState.status === 'won'
        }
        nextLevel={nextLevel}
        onBackToLevels={showLevels}
        onReplay={replay}
        onNext={() => {
          if (nextLevel) navigate(`game/${routeId(nextLevel)}`);
        }}
      />
    </div>
  );
}
