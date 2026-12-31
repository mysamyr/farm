import { ConfirmationModal } from '@game/client-core/components';
import { useModal } from '@game/client-core/hooks';

import { useCustomLevels } from '../../hooks/useCustomLevels.js';
import { useGameboardState } from '../../hooks/useGameboardState.js';
import { useShikakuTranslation } from '../../hooks/useShikakuTranslation.js';
import styles from '../../styles/Shikaku.module.css';
import { levels } from '../../utils/game/levels.js';
import { EditorPage } from '../Editor/index.js';
import { GamePage } from '../Game/index.js';
import { LevelsPage } from '../Levels/index.js';

export function Gameboard() {
  const { showModal } = useModal();
  const t = useShikakuTranslation();
  const { customLevels, customLevelsUnavailable, saveLevel, deleteLevel } =
    useCustomLevels({ onSaved: showLevels, confirm });
  const {
    activeState,
    commitRectangle,
    currentLevel,
    currentSolved,
    nextLevel,
    preview,
    previousLevel,
    progression,
    replay,
    resetProgress,
    routing,
    setPreview,
  } = useGameboardState({
    customLevels,
    customLevelsUnavailable,
    confirm,
  });
  const { activeRoute, editingLevel, playableLevel, playLevel } = routing;

  function showLevels() {
    routing.showLevels();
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

  return (
    <div className={styles.root}>
      {activeRoute === 'game' ? (
        currentLevel &&
        currentLevel.id === playableLevel?.id && (
          <GamePage
            state={activeState}
            level={currentLevel}
            preview={preview}
            onPreview={setPreview}
            onCommit={commitRectangle}
            onBack={showLevels}
            onReset={replay}
            onPrevious={
              previousLevel ? () => playLevel(previousLevel) : undefined
            }
            onNext={nextLevel ? () => playLevel(nextLevel) : undefined}
            nextDisabled={!currentSolved}
          />
        )
      ) : activeRoute === 'editor' ? (
        <EditorPage
          key={editingLevel?.id ?? 'new'}
          level={editingLevel ?? null}
          levels={customLevels}
          onSave={saveLevel}
          onCancel={showLevels}
        />
      ) : (
        <LevelsPage
          levels={levels}
          progress={progression}
          customLevels={customLevels}
          customLevelsUnavailable={customLevelsUnavailable}
          onPlay={playLevel}
          onCreate={() => routing.openEditor()}
          onEdit={routing.openEditor}
          onDelete={deleteLevel}
          onExit={routing.exitToHub}
          onResetProgress={resetProgress}
        />
      )}
    </div>
  );
}
