import { GAME_WIN_EVENT, LanguageCode } from '@game/client-core/constants';
import { useModalStore, useSnackbarStore } from '@game/client-core/store';
import { act, fireEvent, render, screen } from '@testing-library/react';
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { stubBoardPointer } from '../../../../../test/board-pointer.js';

import { getShikakuTranslations } from '../../i18n/index.js';
import type { Level } from '../../types/index.js';
import { hasSolution } from '../../utils/editor/solver.js';

import { Gameboard } from './index.js';

const t = getShikakuTranslations(LanguageCode.EN).game;
const PROGRESS_KEY = 'shikaku.progress.v1';
const LEVELS_KEY = 'shikaku.custom-levels.v1';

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
  stubBoardPointer();
  vi.stubGlobal('Worker', InlineWorker);
});

function open(url = '/shikaku/play/') {
  render(
    <MemoryRouter initialEntries={[url]}>
      <LocationProbe />
      <Routes>
        <Route path="/:gameId/play/*" element={<Gameboard />} />
        <Route path="/" element={<p>Hub</p>} />
      </Routes>
    </MemoryRouter>
  );
}

function LocationProbe() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <span data-testid="url">{pathname + search}</span>
      <button type="button" onClick={() => void navigate(-1)}>
        History back
      </button>
    </>
  );
}

const button = (name: string) => screen.getByRole('button', { name });
const click = (name: string) => fireEvent.click(button(name));
const message = () => useSnackbarStore.getState().message;
const url = () => screen.getByTestId('url').textContent;

function drag(from: [number, number], to: [number, number]): void {
  const board = screen.getByLabelText(t.board);
  const at = ([row, col]: [number, number]) => ({
    clientX: col,
    clientY: row,
    pointerId: 1,
    isPrimary: true,
    button: 0,
  });
  fireEvent.pointerDown(board, at(from));
  fireEvent.pointerUp(board, at(to));
}

function solveFirstLevel(): void {
  drag([0, 0], [0, 2]);
  drag([1, 0], [2, 0]);
  drag([1, 1], [2, 2]);
}

/** Runs the confirm action of the modal the app asked the shell to show. */
function confirmModal(): void {
  const props = useModalStore.getState().modal!.props as {
    onConfirm: () => void;
  };
  act(() => props.onConfirm());
}

describe('playing', () => {
  it('opens the level list at the canonical play URL', () => {
    open('/shikaku/play');

    expect(screen.getByRole('heading', { name: t.levels })).toBeTruthy();
    expect(url()).toBe('/shikaku/play/');
  });

  it('unlocks the next level after a win and remembers it', () => {
    const onWin = vi.fn();
    window.addEventListener(GAME_WIN_EVENT, onWin, { once: true });
    open();
    expect(button(t.level('2'))).toHaveProperty('disabled', true);

    click(t.level('1'));
    expect(url()).toBe('/shikaku/play/game?level=1');
    expect(screen.queryByRole('button', { name: t.previous })).toBeNull();
    expect(button(t.next)).toHaveProperty('disabled', true);
    solveFirstLevel();

    expect(onWin).toHaveBeenCalledOnce();
    expect(JSON.parse(localStorage.getItem(PROGRESS_KEY)!)).toEqual({
      completed: ['1'],
      unlocked: ['1', '2'],
    });
    click(t.next);
    expect(screen.getByRole('heading', { name: t.level('2') })).toBeTruthy();
    expect(url()).toBe('/shikaku/play/game?level=2');
    expect(button(t.previous)).toBeTruthy();

    click('History back');
    expect(url()).toBe('/shikaku/play/game?level=1');
    expect(screen.getByRole('heading', { name: t.level('1') })).toBeTruthy();
  });

  it('clears the board on reset', () => {
    open('/shikaku/play/game?level=1');

    drag([0, 0], [0, 2]);
    click(t.resetBoard);
    drag([1, 0], [2, 0]);
    drag([1, 1], [2, 2]);
    expect(button(t.next)).toHaveProperty('disabled', true);

    drag([0, 0], [0, 2]);
    expect(button(t.next)).toHaveProperty('disabled', false);
  });

  it('keeps the win when progress cannot be saved', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    open('/shikaku/play/game?level=1');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage unavailable');
    });

    solveFirstLevel();

    expect(message()).toBe(t.progressError);
    expect(button(t.next)).toHaveProperty('disabled', false);
  });

  it.each(['game', 'game?level=2', 'game?level=c-Deleted', 'editor?level=1'])(
    'refuses to open %s',
    route => {
      open(`/shikaku/play/${route}`);

      expect(screen.getByRole('heading', { name: t.levels })).toBeTruthy();
      expect(url()).toBe('/shikaku/play/');
      expect(message()).toBe(t.invalidLevel);
    }
  );

  it('forgets progress after confirmation', () => {
    open('/shikaku/play/game?level=1');
    solveFirstLevel();
    click(t.back);
    expect(url()).toBe('/shikaku/play/');
    expect(button(t.level('2'))).toHaveProperty('disabled', false);

    click(t.reset);
    confirmModal();

    expect(button(t.level('2'))).toHaveProperty('disabled', true);
    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull();
  });

  it('returns to the hub', () => {
    open();
    click(t.back);
    expect(screen.getByText('Hub')).toBeTruthy();
  });

  it('starts over when saved data is damaged', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem(PROGRESS_KEY, '{');
    localStorage.setItem(LEVELS_KEY, '{');

    open();

    expect(message()).toBe(`${t.loadError} ${t.progressLoadError}`);
    expect(button(t.level('1'))).toHaveProperty('disabled', false);
    // Creating a level would overwrite the damaged data.
    expect(button(t.createLevel)).toHaveProperty('disabled', true);
  });
});

describe('custom levels', () => {
  const type = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const press = (element: Element, key: string) =>
    fireEvent.keyDown(element, { key });
  const status = () => screen.getByRole('status').textContent;

  function draw(name: string, clue: string): void {
    type(t.levelName, name);
    type(t.width, '4');
    type(t.height, '3');
    for (const digit of clue) {
      press(screen.getByLabelText(t.customBoard).firstElementChild!, digit);
    }
  }

  it('can be created, played and deleted', () => {
    open();
    click(t.createLevel);
    expect(url()).toBe('/shikaku/play/editor');
    draw('Пазл 1', '12');
    click(t.save);

    expect(url()).toBe('/shikaku/play/');
    expect(localStorage.getItem(LEVELS_KEY)).toBe('["Пазл 1|4,3|0,0-12"]');
    click(t.playLevel('Пазл 1'));
    expect(url()).toBe('/shikaku/play/game?level=c-%D0%9F%D0%B0%D0%B7%D0%BB+1');
    drag([0, 0], [2, 3]);
    expect(screen.queryByRole('button', { name: t.previous })).toBeNull();
    expect(screen.queryByRole('button', { name: t.next })).toBeNull();
    expect(button(t.resetBoard)).toBeTruthy();
    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull();

    click(t.back);
    click(t.deleteNamedLevel('Пазл 1'));
    confirmModal();
    expect(screen.queryByText('Пазл 1')).toBeNull();
    expect(localStorage.getItem(LEVELS_KEY)).toBe('[]');
  });

  it('can be edited in place', () => {
    localStorage.setItem(LEVELS_KEY, '["Old|2,1|0,0-2"]');
    open();

    click(t.editNamedLevel('Old'));
    expect(url()).toBe('/shikaku/play/editor?level=c-Old');
    type(t.levelName, 'New');
    click(t.save);

    expect(localStorage.getItem(LEVELS_KEY)).toBe('["New|2,1|0,0-2"]');
  });

  it('opens a saved custom level from an editor deep link', () => {
    const link = '/shikaku/play/editor?level=c-%D0%96%2F%2B%26%23';
    localStorage.setItem(LEVELS_KEY, '["Ж/+&#|2,1|0,0-2"]');

    open(link);

    expect(screen.getByLabelText(t.levelName)).toHaveProperty('value', 'Ж/+&#');
    expect(url()).toBe(link);
  });

  it('keeps a custom level when deletion cannot be saved', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem(LEVELS_KEY, '["Old|2,1|0,0-2"]');
    open();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage unavailable');
    });

    click(t.deleteNamedLevel('Old'));
    confirmModal();

    expect(screen.getByText('Old')).toBeTruthy();
    expect(localStorage.getItem(LEVELS_KEY)).toBe('["Old|2,1|0,0-2"]');
    expect(message()).toBe(t.deleteError);
  });

  it('keep the draft when saving fails', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    open('/shikaku/play/editor');
    draw('New', '12');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Quota exceeded');
    });

    click(t.save);

    expect(status()).toBe(t.saveError);
    expect(screen.getByLabelText(t.levelName)).toHaveProperty('value', 'New');
  });
});
