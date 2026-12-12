import type { Level } from '../../../types/index.js';

import { createLevel } from './level-factory.js';

export function encodeLevel(level: Level): string {
  const clues = level.cells
    .filter(cell => cell.blocked || cell.clue !== null)
    .map(cell => `${cell.row},${cell.col}-${cell.blocked ? 0 : cell.clue}`)
    .join(';');
  return `${level.name}|${level.width},${level.height}|${clues}`;
}

export function decodeCustomLevel(encoded: string): Level {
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
