import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

import { useShikakuTranslation } from '../hooks/useShikakuTranslation.js';
import styles from '../styles/board.module.css';
import type { Level, Rectangle } from '../types/index.js';
import { bindBoardInteraction } from '../utils/board/pointer-interaction.js';
import {
  containsCell,
  isRectanglePlayable,
  isRectangleValid,
} from '../utils/game/rules.js';

const blockColors = [
  { background: '#c9f0d7', border: '#83b995' },
  { background: '#c4e7f7', border: '#80b2ca' },
  { background: '#d8d1f5', border: '#a49acb' },
  { background: '#f5cfe3', border: '#c996b2' },
  { background: '#f8d3c7', border: '#ca9b8c' },
  { background: '#f7e3b2', border: '#c5ad70' },
  { background: '#e5efb9', border: '#adbc7d' },
  { background: '#bfeae3', border: '#7dbbb1' },
  { background: '#cbdcf8', border: '#94abd1' },
  { background: '#e9cef3', border: '#b799c4' },
  { background: '#f6d5d4', border: '#c99c9b' },
  { background: '#e9dec9', border: '#b9aa8e' },
];

interface GameBoardProps {
  level: Level;
  rectangles: Rectangle[];
  preview: Rectangle | null;
  canInteract: boolean;
  onPreview: (rectangle: Rectangle | null) => void;
  onCommit: (rectangle: Rectangle) => void;
}

export function GameBoard({
  level,
  rectangles,
  preview,
  canInteract,
  onPreview,
  onCommit,
}: GameBoardProps) {
  const t = useShikakuTranslation();
  const [board, setBoard] = useState<HTMLDivElement | null>(null);
  const colors = useRef(new Map<string, (typeof blockColors)[number]>());
  const callbacks = useRef({ onPreview, onCommit });
  callbacks.current = { onPreview, onCommit };

  useEffect(() => {
    if (!board) return;
    const interaction = bindBoardInteraction(board, {
      canInteract: () => canInteract,
      isRectanglePlayable: rectangle => isRectanglePlayable(level, rectangle),
      onPreview: rectangle => callbacks.current.onPreview(rectangle),
      onCommit: rectangle => callbacks.current.onCommit(rectangle),
    });
    return interaction.dispose;
  }, [board, canInteract, level]);

  const rectangleKeys = new Set(
    rectangles.map(rectangle => JSON.stringify(rectangle))
  );
  for (const key of colors.current.keys()) {
    if (!rectangleKeys.has(key)) colors.current.delete(key);
  }
  for (const rectangle of rectangles) {
    const key = JSON.stringify(rectangle);
    if (!colors.current.has(key)) {
      const available = blockColors.filter(
        color => ![...colors.current.values()].includes(color)
      );
      const choices = available.length ? available : blockColors;
      colors.current.set(
        key,
        choices[Math.floor(Math.random() * choices.length)]!
      );
    }
  }

  return (
    <div
      className={`${styles.board} ${styles.gameBoard}`}
      aria-label={t.board}
      data-sidebar-swipe-disabled="true"
      ref={setBoard}
      style={{ '--columns': level.width } as CSSProperties}
    >
      {level.cells.map(cell => {
        const clue = cell.blocked ? null : cell.clue;
        const rectangle = cell.blocked
          ? undefined
          : rectangles.find(candidate => containsCell(candidate, cell));
        const color = rectangle
          ? colors.current.get(JSON.stringify(rectangle))
          : undefined;
        const valid = !!rectangle && isRectangleValid(level, rectangle);
        const edges = rectangle
          ? {
              top: cell.row === rectangle.top,
              right: cell.col === rectangle.right,
              bottom: cell.row === rectangle.bottom,
              left: cell.col === rectangle.left,
            }
          : null;
        const className = [
          styles.cell,
          cell.blocked ? styles.blocked : '',
          rectangle ? styles.placed : '',
          valid ? styles.blockCell : '',
          edges?.top ? styles.edgeTop : '',
          edges?.right ? styles.edgeRight : '',
          edges?.bottom ? styles.edgeBottom : '',
          edges?.left ? styles.edgeLeft : '',
          valid && edges?.top ? styles.blockTop : '',
          valid && edges?.right ? styles.blockRight : '',
          valid && edges?.bottom ? styles.blockBottom : '',
          valid && edges?.left ? styles.blockLeft : '',
          preview && containsCell(preview, cell) ? styles.preview : '',
        ]
          .filter(Boolean)
          .join(' ');
        const style: CSSProperties = {
          gridRow: cell.row + 1,
          gridColumn: cell.col + 1,
          ...(color
            ? {
                '--placed-background': color.background,
                '--placed-border': color.border,
              }
            : {}),
        };
        return (
          <div
            key={`${cell.row},${cell.col}`}
            className={className}
            data-row={cell.row}
            data-col={cell.col}
            aria-label={t.cell(cell.row + 1, cell.col + 1, cell.blocked, clue)}
            style={style}
          >
            {clue}
          </div>
        );
      })}
    </div>
  );
}
