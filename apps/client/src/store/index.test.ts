import { CHAT_HISTORY_LIMIT, GameId } from '@game/shared/constants';
import { beforeEach, describe, expect, it } from 'vitest';

import { LOCAL_STORAGE_KEY, Theme } from '../constants/index.js';
import { FARM, resetApp } from '../test/harness.js';

import {
  useChatStore,
  useConnectionStore,
  useGamesStore,
  useThemeStore,
} from './index.js';

beforeEach(resetApp);

describe('chat', () => {
  const chat = () => useChatStore.getState();
  const message = (id: string) => ({
    id,
    authorId: 'ben',
    authorName: 'Ben',
    text: id,
  });
  const ids = () => chat().messages.map(({ id }) => id);

  beforeEach(() => chat().reset('room'));

  it('ignores other rooms and repeated messages', () => {
    chat().addMessage('other', message('a'), false);
    chat().setHistory('other', [message('b')]);
    chat().addMessage('room', message('c'), false);
    chat().addMessage('room', message('c'), false);

    expect(ids()).toEqual(['c']);
  });

  it('counts unread messages from others while closed', () => {
    chat().addMessage('room', message('a'), false);
    chat().addMessage('room', message('b'), true);
    expect(chat().unread).toBe(1);

    chat().setOpen(true);
    expect(chat().unread).toBe(0);
    chat().addMessage('room', message('c'), false);
    expect(chat().unread).toBe(0);
  });

  it('puts history before messages that arrived meanwhile', () => {
    chat().addMessage('room', message('b'), false);
    chat().addMessage('room', message('c'), false);

    chat().setHistory('room', [message('a'), message('b')]);

    expect(ids()).toEqual(['a', 'b', 'c']);
  });

  it('keeps only the newest messages', () => {
    for (let id = 0; id <= CHAT_HISTORY_LIMIT; id++) {
      chat().addMessage('room', message(String(id)), true);
    }

    expect(ids()).toHaveLength(CHAT_HISTORY_LIMIT);
    expect(ids()[0]).toBe('1');
  });
});

it('finds games and the default one', () => {
  const { getGame, getDefaultGameId, setGames } = useGamesStore.getState();

  expect(getGame(GameId.farm)).toBe(FARM);
  expect(getDefaultGameId()).toBe(GameId.farm);
  setGames([]);
  expect(getDefaultGameId()).toBeNull();
});

it('counts at least the current player as online', () => {
  useConnectionStore.getState().setOnline(0);
  expect(useConnectionStore.getState().online).toBe(1);
});

it('remembers the theme', () => {
  useThemeStore.getState().setTheme(Theme.DARK);

  expect(useThemeStore.getState().theme).toBe(Theme.DARK);
  expect(localStorage.getItem(LOCAL_STORAGE_KEY.THEME)).toBe('dark');
});
