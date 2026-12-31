import { fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { stubBoardPointer } from '../../../../../test/board-pointer.js';
import type { Rectangle } from '../../types/index.js';

import { bindBoardInteraction } from './pointer-interaction.js';

const onPreview = vi.fn<(rectangle: Rectangle | null) => void>();
const onCommit = vi.fn<(rectangle: Rectangle) => void>();
let board: HTMLElement;
let canInteract: boolean;
let dispose: () => void;

/** Pointer coordinates are cell coordinates; see `stubBoardPointer`. */
const at = (row: number, col: number, pointerId = 1) => ({
  clientX: col,
  clientY: row,
  pointerId,
  isPrimary: true,
  button: 0,
});

beforeEach(() => {
  stubBoardPointer();
  onPreview.mockReset();
  onCommit.mockReset();
  canInteract = true;
  board = document.createElement('div');
  for (const index of Array(9).keys()) {
    const cell = document.createElement('div');
    cell.dataset.row = String(Math.floor(index / 3));
    cell.dataset.col = String(index % 3);
    board.append(cell);
  }
  document.body.append(board);
  ({ dispose } = bindBoardInteraction(board, {
    canInteract: () => canInteract,
    // The bottom right cell is unavailable.
    isRectanglePlayable: ({ bottom, right }) => !(bottom === 2 && right === 2),
    onPreview,
    onCommit,
  }));
});
afterEach(() => {
  dispose();
  board.remove();
});

it('previews while dragging and commits on release', () => {
  fireEvent.pointerDown(board, at(1, 1));
  fireEvent.pointerMove(board, at(0, 0));
  fireEvent.pointerUp(board, at(0, 0));

  const dragged = { top: 0, left: 0, bottom: 1, right: 1 };
  expect(onPreview.mock.calls).toEqual([
    [{ top: 1, left: 1, bottom: 1, right: 1 }],
    [dragged],
    [null],
  ]);
  expect(onCommit).toHaveBeenCalledExactlyOnceWith(dragged);
});

it('commits the last playable rectangle when released elsewhere', () => {
  fireEvent.pointerDown(board, at(0, 0));
  fireEvent.pointerMove(board, at(1, 1));
  fireEvent.pointerMove(board, at(2, 2));
  fireEvent.pointerUp(board, at(50, 50));

  expect(onCommit).toHaveBeenCalledExactlyOnceWith({
    top: 0,
    left: 0,
    bottom: 1,
    right: 1,
  });
});

it('ignores other buttons, other pointers and blocked starts', () => {
  fireEvent.pointerDown(board, { ...at(0, 0), button: 2 });
  fireEvent.pointerDown(board, { ...at(0, 0), isPrimary: false });
  fireEvent.pointerDown(board, at(2, 2));
  canInteract = false;
  fireEvent.pointerDown(board, at(0, 0));
  expect(onPreview).not.toHaveBeenCalled();

  canInteract = true;
  fireEvent.pointerDown(board, at(0, 0));
  fireEvent.pointerUp(board, at(1, 1, 2));
  expect(onCommit).not.toHaveBeenCalled();
});

it.each<[string, () => void]>([
  ['the pointer is cancelled', () => fireEvent.pointerCancel(board, at(0, 0))],
  ['the window loses focus', () => fireEvent.blur(window)],
  ['the board is removed', () => dispose()],
])('drops the drag when %s', (_name, interrupt) => {
  fireEvent.pointerDown(board, at(0, 0));

  interrupt();
  fireEvent.pointerUp(board, at(1, 1));

  expect(onPreview).toHaveBeenLastCalledWith(null);
  expect(onCommit).not.toHaveBeenCalled();
});
