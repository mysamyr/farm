import type { Cell, Level } from '../../../types/index.js';

export function hasSolution({ width, height, cells }: Level): boolean {
  const playable = cells
    .filter(cell => !cell.blocked)
    .map(cell => cell.row * width + cell.col);
  const clues = cells.filter(
    (cell): cell is Cell & { clue: number } =>
      !cell.blocked && cell.clue !== null
  );
  if (
    playable.length === 0 ||
    clues.reduce((sum, cell) => sum + cell.clue, 0) !== playable.length
  ) {
    return false;
  }
  const candidatesByCell: number[][][] = cells.map(() => []);
  for (const clue of clues) {
    const area = clue.clue;
    if (!Number.isInteger(area) || area < 1) return false;
    for (let rows = 1; rows <= Math.min(area, height); rows++) {
      const cols = area / rows;
      if (!Number.isInteger(cols) || cols > width) continue;
      const lastTop = Math.min(clue.row, height - rows);
      const lastLeft = Math.min(clue.col, width - cols);
      for (let top = Math.max(0, clue.row - rows + 1); top <= lastTop; top++) {
        for (
          let left = Math.max(0, clue.col - cols + 1);
          left <= lastLeft;
          left++
        ) {
          const candidate: number[] = [];
          for (let row = top; row < top + rows; row++) {
            for (let col = left; col < left + cols; col++) {
              const cell = cells[row * width + col];
              if (
                cell &&
                !cell.blocked &&
                (cell === clue || cell.clue === null)
              ) {
                candidate.push(row * width + col);
              }
            }
          }
          if (candidate.length !== area) continue;
          for (const index of candidate)
            candidatesByCell[index]?.push(candidate);
        }
      }
    }
  }
  const covered = new Set<number>();
  function search(): boolean {
    if (covered.size === playable.length) return true;
    let options: number[][] | null = null;
    for (const index of playable) {
      if (covered.has(index)) continue;
      const available = (candidatesByCell[index] ?? []).filter(candidate =>
        candidate.every(cell => !covered.has(cell))
      );
      if (available.length === 0) return false;
      if (!options || available.length < options.length) options = available;
      if (options.length === 1) break;
    }
    for (const candidate of options ?? []) {
      for (const cell of candidate) covered.add(cell);
      if (search()) return true;
      for (const cell of candidate) covered.delete(cell);
    }
    return false;
  }
  return search();
}
