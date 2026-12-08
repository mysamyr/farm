import type { Level } from '../../../types/index.js';

function createLevel(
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

export function encodeLevel(level: Level): string {
  const clues = level.cells
    .filter(cell => cell.blocked || cell.clue !== null)
    .map(cell => `${cell.row},${cell.col}-${cell.blocked ? 0 : cell.clue}`)
    .join(';');
  return `${level.name}|${level.width},${level.height}|${clues}`;
}

function decodeLevel(encoded: string): Level {
  const [name, dimensions, clueList, ...extra] = encoded.split('|');
  if (!name || !dimensions || clueList === undefined || extra.length > 0) {
    throw new Error(`Invalid level string: ${encoded}`);
  }
  const [widthText, heightText, ...extraDimensions] = dimensions.split(',');
  const width = Number(widthText);
  const height = Number(heightText);
  if (
    extraDimensions.length > 0 ||
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1
  ) {
    throw new Error(`Invalid level dimensions: ${dimensions}`);
  }
  const clues = new Map<string, number>();
  for (const part of clueList ? clueList.split(';') : []) {
    const match = /^(\d+),(\d+)-(\d+)$/.exec(part);
    if (!match) throw new Error(`Invalid level clue: ${part}`);
    const row = Number(match[1]);
    const col = Number(match[2]);
    if (row >= height || col >= width) {
      throw new Error(`Level clue is out of bounds: ${part}`);
    }
    const key = `${row},${col}`;
    if (clues.has(key)) throw new Error(`Duplicate level clue: ${key}`);
    clues.set(key, Number(match[3]));
  }
  const id = name.startsWith('Level ') ? name.slice('Level '.length) : name;
  return createLevel(id, name, width, height, (row, col) =>
    clues.get(`${row},${col}`)
  );
}

export const levels: Level[] = [
  '1|3,3|0,0-3;1,0-2;2,2-4',
  '2|4,4|0,1-3;1,0-6;2,2-3;3,3-4',
  '3|5,5|0,1-5;1,2-2;1,4-2;3,2-2;3,3-2;4,1-8;4,2-2;4,4-2',
  '4|6,5|0,4-6;1,1-2;1,4-8;1,5-4;3,0-3;3,1-3;3,2-4',
  '5|6,6|0,5-8;1,0-5;2,3-9;4,3-6;5,0-2;5,3-2;5,4-4',
  '6|7,5|0,0-6;0,3-4;1,5-4;2,0-0;2,4-6;3,0-3;3,5-3;4,1-2;4,2-1;4,3-2;4,4-0;4,6-2',
].map(decodeLevel);
