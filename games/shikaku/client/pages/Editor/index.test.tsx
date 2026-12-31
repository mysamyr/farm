import { LanguageCode } from '@game/client-core/constants';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';

import { getShikakuTranslations } from '../../i18n/index.js';
import type { Level } from '../../types/index.js';
import { createLevel } from '../../utils/editor/level-factory.js';
import { hasSolution } from '../../utils/editor/solver.js';

import { EditorPage } from './index.js';

const t = getShikakuTranslations(LanguageCode.EN).game;
const onSave = vi.fn<(level: Level, editingId: string | null) => null>();

/** Runs the solver at once instead of in a real worker. */
class InlineWorker extends EventTarget {
  terminate = vi.fn();
  postMessage(level: Level): void {
    this.dispatchEvent(
      new MessageEvent('message', { data: hasSolution(level) })
    );
  }
}

beforeEach(() => {
  onSave.mockReset().mockReturnValue(null);
  vi.stubGlobal('Worker', InlineWorker);
});

function open(levels: Level[] = []): void {
  render(
    <MemoryRouter>
      <EditorPage
        level={null}
        levels={levels}
        onSave={onSave}
        onCancel={() => {}}
      />
    </MemoryRouter>
  );
}

const button = (name: string) => screen.getByRole('button', { name });
const click = (name: string) => fireEvent.click(button(name));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const cell = (row: number, col: number, clue: number | null = null) =>
  button(t.cell(row, col, false, clue));
const press = (element: Element, key: string) =>
  fireEvent.keyDown(element, { key });
const status = () => screen.getByRole('status').textContent;
const board = () => screen.getByLabelText(t.customBoard);

/** A 4 by 3 board with the clue typed into its first cell. */
function draw(name: string, clue: string): void {
  type(t.levelName, name);
  type(t.width, '4');
  type(t.height, '3');
  for (const digit of clue) press(board().firstElementChild!, digit);
}

it('saves a solvable level', () => {
  open();
  draw('New', '12');

  click(t.save);

  expect(onSave).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ name: 'New', width: 4, height: 3 }),
    null
  );
});

it('does not save without a solution or a unique name', () => {
  open([{ ...createLevel('custom:Taken', 'Taken', 2, 1) }]);

  draw('New', '5');
  click(t.save);
  expect(status()).toBe(t.noSolution);

  type(t.levelName, 'taken');
  click(t.save);
  expect(status()).toBe(t.validation.duplicate);
  expect(onSave).not.toHaveBeenCalled();
});

it('can be edited with the keyboard', () => {
  open();

  press(cell(1, 1), 'ArrowRight');
  expect(document.activeElement).toBe(cell(1, 2));
  press(cell(1, 2), 'q');
  expect(button(t.cell(1, 2, true, null))).toBeTruthy();
  press(button(t.cell(1, 2, true, null)), '7');
  expect(cell(1, 2, 7)).toBeTruthy();
  press(cell(1, 2, 7), 'Backspace');
  expect(cell(1, 2)).toBeTruthy();
  press(cell(1, 2), 'ArrowUp');
  expect(document.activeElement).toBe(cell(1, 2));
  press(cell(1, 2), '0');
  expect(status()).toBe(t.enterClue(25));

  press(cell(1, 2), '3');
  click(t.resetDraft);
  expect(cell(1, 2)).toBeTruthy();
});

it('keeps the board while the size is invalid', () => {
  open();

  type(t.width, '99');

  expect(board().children).toHaveLength(25);
  type(t.width, '2');
  expect(board().children).toHaveLength(10);
});

it('reports a solver that cannot start', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubGlobal('Worker', undefined);
  open();
  draw('New', '12');

  click(t.save);

  expect(status()).toBe(t.solverError);
});
