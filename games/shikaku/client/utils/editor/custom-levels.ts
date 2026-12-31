import type { Level } from '../../types/index.js';

import { encodeLevel, decodeCustomLevel } from './level-codec.js';
import { createLevel } from './level-factory.js';

const STORAGE_KEY = 'shikaku.custom-levels.v1';
export const MAX_BOARD_SIZE = 20;
export const CUSTOM_LEVEL_ID_PREFIX = 'custom:';
export const customLevelId = (name: string) =>
  `${CUSTOM_LEVEL_ID_PREFIX}${name}`;

export function createCustomLevel(width = 5, height = 5): Level {
  return createLevel('', '', width, height);
}

export function resizeCustomLevel(
  level: Level,
  width: number,
  height: number
): Level {
  return createLevel(level.id, level.name, width, height, (row, col) => {
    const cell =
      row < level.height && col < level.width
        ? level.cells[row * level.width + col]
        : undefined;
    return cell && (cell.blocked ? 0 : cell.clue);
  });
}

export function validateCustomLevel(
  level: Level,
  existing: Level[],
  editingId: string | null
): 'name' | 'separator' | 'duplicate' | 'size' | 'clues' | null {
  const name = level.name.trim();
  const area = level.width * level.height;
  if (!name) return 'name';
  if (name.includes('|')) return 'separator';
  if (
    existing.some(
      candidate =>
        candidate.id !== editingId &&
        candidate.name.trim().toLowerCase() === name.toLowerCase()
    )
  ) {
    return 'duplicate';
  }
  if (
    ![level.width, level.height].every(
      size => Number.isInteger(size) && size >= 1 && size <= MAX_BOARD_SIZE
    )
  ) {
    return 'size';
  }
  if (
    level.cells.length !== area ||
    level.cells.some(
      (cell, index) =>
        cell.row !== Math.floor(index / level.width) ||
        cell.col !== index % level.width ||
        (cell.clue !== null &&
          (cell.blocked ||
            !Number.isInteger(cell.clue) ||
            cell.clue < 1 ||
            cell.clue > area))
    )
  ) {
    return 'clues';
  }
  return null;
}

export function loadCustomLevels(): Level[] {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === null) return [];
  const value: unknown = JSON.parse(stored);
  if (
    !Array.isArray(value) ||
    !value.every((item: unknown) => typeof item === 'string')
  ) {
    throw new Error('Saved custom levels must be an array of encoded strings.');
  }
  const levels: Level[] = [];
  for (const encoded of value) {
    const level = decodeCustomLevel(encoded);
    level.name = level.name.trim();
    level.id = customLevelId(level.name);
    const error = validateCustomLevel(level, levels, null);
    if (error) throw new Error(error);
    levels.push(level);
  }
  return levels;
}

export function saveCustomLevels(levels: Level[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(levels.map(encodeLevel)));
}
