import type { Level } from '../../../types/index.js';

export function createLevel(
  id: string,
  name: string,
  width: number,
  height: number,
  valueAt: (row: number, col: number) => number | null | undefined = () => null
): Level {
  return {
    id,
    name,
    width,
    height,
    cells: Array.from({ length: width * height }, (_, index) => {
      const row = Math.floor(index / width);
      const col = index % width;
      const value = valueAt(row, col) ?? null;
      return {
        row,
        col,
        clue: value === 0 ? null : value,
        blocked: value === 0,
      };
    }),
  };
}
