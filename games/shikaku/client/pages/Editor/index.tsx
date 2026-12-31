import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, FormEvent, KeyboardEvent } from 'react';

import { Button } from '@game/client-core/components';

import { PageHeader } from '../../components/PageHeader.js';
import { useShikakuTranslation } from '../../hooks/useShikakuTranslation.js';
import boardStyle from '../../styles/board.module.css';
import appStyle from '../../styles/Shikaku.module.css';
import type { Level } from '../../types/index.js';
import {
  createCustomLevel,
  customLevelId,
  MAX_BOARD_SIZE,
  resizeCustomLevel,
  validateCustomLevel,
} from '../../utils/editor/custom-levels.js';

import style from './index.module.css';

interface EditorPageProps {
  level: Level | null;
  levels: Level[];
  onSave: (level: Level, editingId: string | null) => string | null;
  onCancel: () => void;
}

const clone = (level: Level) => structuredClone(level);

export function EditorPage({
  level,
  levels,
  onSave,
  onCancel,
}: EditorPageProps) {
  const t = useShikakuTranslation();
  const [initial] = useState(() => clone(level ?? createCustomLevel()));
  const [draft, setDraft] = useState(initial);
  const [selected, setSelected] = useState(0);
  const [status, setStatus] = useState('');
  const [checking, setChecking] = useState(false);
  const [name, setName] = useState(draft.name);
  const [widthText, setWidthText] = useState(String(draft.width));
  const [heightText, setHeightText] = useState(String(draft.height));
  const worker = useRef<Worker | null>(null);
  const appendDigit = useRef(false);
  const focusSelected = useRef(false);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const widthInput = useRef<HTMLInputElement>(null);
  const heightInput = useRef<HTMLInputElement>(null);

  useEffect(
    () => () => {
      worker.current?.terminate();
    },
    []
  );

  useLayoutEffect(() => {
    if (!focusSelected.current) return;
    focusSelected.current = false;
    cells.current[selected]?.focus();
  }, [selected, draft.cells]);

  function select(index: number) {
    appendDigit.current = false;
    focusSelected.current = true;
    setSelected(index);
  }

  function resize(dimension: 'width' | 'height', value: string) {
    if (dimension === 'width') setWidthText(value);
    else setHeightText(value);
    appendDigit.current = false;
    const width = widthInput.current?.valueAsNumber ?? Number(widthText);
    const height = heightInput.current?.valueAsNumber ?? Number(heightText);
    const isValidSize = (size: number) =>
      Number.isInteger(size) && size >= 1 && size <= MAX_BOARD_SIZE;
    const valid = isValidSize(width) && isValidSize(height);
    for (const input of [widthInput.current, heightInput.current]) {
      input?.setCustomValidity(valid ? '' : t.enterSize(MAX_BOARD_SIZE));
    }
    if (!valid) {
      (dimension === 'width'
        ? widthInput
        : heightInput
      ).current?.reportValidity();
      return;
    }
    setDraft(current => resizeCustomLevel(current, width, height));
    setSelected(0);
    setStatus('');
  }

  function editCell(event: KeyboardEvent<HTMLDivElement>) {
    const cell = draft.cells[selected];
    if (!cell) return;
    const moves: Record<string, number> = {
      ArrowLeft: cell.col > 0 ? -1 : 0,
      ArrowRight: cell.col < draft.width - 1 ? 1 : 0,
      ArrowUp: cell.row > 0 ? -draft.width : 0,
      ArrowDown: cell.row < draft.height - 1 ? draft.width : 0,
    };
    const move = moves[event.key];
    if (move !== undefined) {
      event.preventDefault();
      select(selected + move);
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (/^[0-9]$/.test(event.key)) {
      event.preventDefault();
      const value = Number(
        `${appendDigit.current && cell.clue !== null ? cell.clue : ''}${event.key}`
      );
      const area = draft.width * draft.height;
      if (value < 1 || value > area) {
        setStatus(t.enterClue(area));
        return;
      }
      const next = clone(draft);
      const target = next.cells[selected];
      if (target) {
        target.clue = value;
        target.blocked = false;
      }
      setDraft(next);
      setStatus('');
      appendDigit.current = true;
      return;
    }
    if (['q', 'Q', 'Backspace', 'Delete'].includes(event.key)) {
      event.preventDefault();
      const next = clone(draft);
      const target = next.cells[selected];
      if (target) {
        target.clue = null;
        target.blocked = event.key.toLowerCase() === 'q';
      }
      setDraft(next);
      setStatus('');
      appendDigit.current = false;
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (worker.current) return;
    const next = { ...clone(draft), name: name.trim() };
    const error = validateCustomLevel(next, levels, level?.id ?? null);
    if (error) {
      setStatus(t.validation[error]);
      return;
    }
    setStatus(t.checking);
    setChecking(true);
    try {
      const solver = new Worker(
        new URL('../../workers/solver.worker.ts', import.meta.url),
        { type: 'module' }
      );
      worker.current = solver;
      solver.addEventListener('message', (message: MessageEvent<boolean>) => {
        solver.terminate();
        worker.current = null;
        setChecking(false);
        setStatus(
          message.data
            ? (onSave(
                { ...next, id: customLevelId(next.name) },
                level?.id ?? null
              ) ?? '')
            : t.noSolution
        );
      });
      solver.addEventListener('error', event => {
        event.preventDefault();
        console.error('Could not check the custom level.', event.message);
        solver.terminate();
        worker.current = null;
        setChecking(false);
        setStatus(t.solverError);
      });
      solver.postMessage(next);
    } catch (error) {
      console.error('Could not start the board solver.', error);
      worker.current?.terminate();
      worker.current = null;
      setChecking(false);
      setStatus(t.solverError);
    }
  }

  function reset() {
    worker.current?.terminate();
    worker.current = null;
    setChecking(false);
    setDraft(clone(initial));
    setName(initial.name);
    setWidthText(String(initial.width));
    setHeightText(String(initial.height));
    widthInput.current?.setCustomValidity('');
    heightInput.current?.setCustomValidity('');
    setSelected(0);
    setStatus('');
  }

  return (
    <section id="editor-view" aria-labelledby="editor-heading">
      <PageHeader
        headingId="editor-heading"
        title={level ? t.editLevel : t.createLevel}
        backLabel={t.back}
        onBack={onCancel}
      />
      <ul id="editor-hint" className={style.editorLegend}>
        <li>
          <kbd>0-9</kbd>
          <span>{t.numericLegend}</span>
        </li>
        <li>
          <kbd>Backspace</kbd>
          <span>{t.backspaceLegend}</span>
        </li>
        <li>
          <kbd>Q</kbd>
          <span>{t.unavailableLegend}</span>
        </li>
      </ul>
      <form
        aria-describedby="editor-hint"
        aria-busy={checking || undefined}
        onSubmit={save}
      >
        <div className={style.editorInputs}>
          <label>
            {t.levelName}
            <input
              name="name"
              required
              pattern="[^|]*"
              autoComplete="off"
              value={name}
              onChange={event => setName(event.currentTarget.value)}
              disabled={checking}
            />
          </label>
          <label>
            {t.width}
            <input
              ref={widthInput}
              name="width"
              type="number"
              min="1"
              max={MAX_BOARD_SIZE}
              step="1"
              required
              value={widthText}
              onChange={event => resize('width', event.currentTarget.value)}
              disabled={checking}
            />
          </label>
          <label>
            {t.height}
            <input
              ref={heightInput}
              name="height"
              type="number"
              min="1"
              max={MAX_BOARD_SIZE}
              step="1"
              required
              value={heightText}
              onChange={event => resize('height', event.currentTarget.value)}
              disabled={checking}
            />
          </label>
        </div>
        <div className={boardStyle.boardScroll}>
          <div
            className={`${boardStyle.board} ${style.editorBoard}`}
            aria-label={t.customBoard}
            aria-describedby="editor-hint"
            style={{ '--columns': draft.width } as CSSProperties}
            onKeyDown={editCell}
            onBlur={event => {
              if (
                !(event.relatedTarget instanceof Node) ||
                !event.currentTarget.contains(event.relatedTarget)
              ) {
                appendDigit.current = false;
              }
            }}
          >
            {draft.cells.map((cell, index) => {
              const clue = cell.blocked ? null : cell.clue;
              return (
                <button
                  key={`${cell.row},${cell.col}`}
                  ref={element => {
                    cells.current[index] = element;
                  }}
                  className={`${boardStyle.cell} ${style.editorCell}${cell.blocked ? ` ${style.blocked}` : ''}${index === selected ? ` ${style.selected}` : ''}`}
                  type="button"
                  tabIndex={index === selected ? 0 : -1}
                  aria-label={t.cell(
                    cell.row + 1,
                    cell.col + 1,
                    cell.blocked,
                    clue
                  )}
                  disabled={checking}
                  onClick={() => select(index)}
                >
                  {clue}
                </button>
              );
            })}
          </div>
        </div>
        <div className={appStyle.controls}>
          <Button type="submit" disabled={checking}>
            {t.save}
          </Button>
          <Button type="button" onClick={reset} disabled={checking}>
            {t.resetDraft}
          </Button>
        </div>
        <p className={style.editorStatus} role="status" aria-live="polite">
          {status}
        </p>
      </form>
    </section>
  );
}
