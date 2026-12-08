import appStyle from '../../App.module.css';
import { PageHeader, IconButton } from '../../components/Icon.js';
import style from '../../features/board/board.module.css';
import { GameBoard } from '../../features/board/components/GameBoard.js';
import { useShikakuTranslation } from '../../i18n/index.js';
import type { GameState, Level, Rectangle } from '../../types/index.js';

interface GamePageProps {
  state: GameState;
  level: Level;
  preview: Rectangle | null;
  onPreview: (rectangle: Rectangle | null) => void;
  onCommit: (rectangle: Rectangle) => void;
  onBack: () => void;
  onReset: () => void;
}

export function GamePage({
  state,
  level,
  preview,
  onPreview,
  onCommit,
  onBack,
  onReset,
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
        <IconButton icon="reset" label={t.resetBoard} onClick={onReset} />
      </div>
    </section>
  );
}
