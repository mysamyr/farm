import type { CellPosition, Level, Rectangle } from '../../../types/index.js';

export function rectangleBetween(
  start: CellPosition,
  end: CellPosition
): Rectangle {
  return {
    top: Math.min(start.row, end.row),
    left: Math.min(start.col, end.col),
    bottom: Math.max(start.row, end.row),
    right: Math.max(start.col, end.col),
  };
}

export function containsCell(
  rectangle: Rectangle,
  cell: CellPosition
): boolean {
  return (
    cell.row >= rectangle.top &&
    cell.row <= rectangle.bottom &&
    cell.col >= rectangle.left &&
    cell.col <= rectangle.right
  );
}

export function rectanglesOverlap(a: Rectangle, b: Rectangle): boolean {
  return (
    a.left <= b.right &&
    a.right >= b.left &&
    a.top <= b.bottom &&
    a.bottom >= b.top
  );
}

export function isRectanglePlayable(
  level: Level,
  rectangle: Rectangle
): boolean {
  const { top, left, bottom, right } = rectangle;
  return (
    [top, left, bottom, right].every(Number.isInteger) &&
    top >= 0 &&
    left >= 0 &&
    top <= bottom &&
    left <= right &&
    bottom < level.height &&
    right < level.width &&
    !level.cells.some(cell => cell.blocked && containsCell(rectangle, cell))
  );
}

export function isRectangleValid(level: Level, rectangle: Rectangle): boolean {
  if (!isRectanglePlayable(level, rectangle)) return false;
  const clues = level.cells.filter(
    cell => cell.clue !== null && containsCell(rectangle, cell)
  );
  const area =
    (rectangle.bottom - rectangle.top + 1) *
    (rectangle.right - rectangle.left + 1);
  return clues.length === 1 && clues[0]?.clue === area;
}

export function isSolved(level: Level, rectangles: Rectangle[]): boolean {
  const covered = new Set<number>();
  for (const rectangle of rectangles) {
    if (!isRectangleValid(level, rectangle)) return false;
    for (let row = rectangle.top; row <= rectangle.bottom; row++) {
      for (let col = rectangle.left; col <= rectangle.right; col++) {
        const index = row * level.width + col;
        if (covered.has(index)) return false;
        covered.add(index);
      }
    }
  }
  return covered.size === level.cells.filter(cell => !cell.blocked).length;
}
