import { GameBoard } from '../../components/GameBoard.js';
import { IconButton } from '../../components/Icon.js';
import { PageHeader } from '../../components/PageHeader.js';
import { useShikakuTranslation } from '../../hooks/useShikakuTranslation.js';
import style from '../../styles/board.module.css';
import appStyle from '../../styles/Shikaku.module.css';
import type { GameState, Level, Rectangle } from '../../types/index.js';

interface GamePageProps {
  state: GameState;
  level: Level;
  preview: Rectangle | null;
  onPreview: (rectangle: Rectangle | null) => void;
  onCommit: (rectangle: Rectangle) => void;
  onBack: () => void;
  onReset: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  nextDisabled?: boolean;
}

export function GamePage({
  state,
  level,
  preview,
  onPreview,
  onCommit,
  onBack,
  onReset,
  onPrevious,
  onNext,
  nextDisabled = false,
}: GamePageProps) {
  const t = useShikakuTranslation();
  return (
    <section id="board-view" aria-labelledby="board-heading">
      <PageHeader
        headingId="board-heading"
        title={t.level(level.name)}
        backLabel={t.back}
        onBack={onBack}
      />
      <div className={style.boardScroll}>
        <GameBoard
          level={level}
          rectangles={state.rectangles}
          preview={preview}
          canInteract={state.status === 'playing'}
          onPreview={onPreview}
          onCommit={onCommit}
        />
      </div>
      <div className={appStyle.controls}>
        {onPrevious && (
          <IconButton
            icon="arrowLeft"
            label={t.previous}
            onClick={onPrevious}
          />
        )}
        <IconButton icon="reset" label={t.resetBoard} onClick={onReset} />
        {onNext && (
          <IconButton
            icon="arrowRight"
            label={t.next}
            onClick={onNext}
            disabled={nextDisabled}
          />
        )}
      </div>
    </section>
  );
}
