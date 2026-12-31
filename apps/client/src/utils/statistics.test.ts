import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LOCAL_STORAGE_KEY } from '../constants/index.js';

import {
  clearAllStatistics,
  getGameStatistics,
  recordMatch,
  STATISTICS_CHANGED_EVENT,
} from './index.js';

describe('statistics', () => {
  const WIN = { winner: true, players: 2 };
  const store = (value: unknown) =>
    localStorage.setItem(LOCAL_STORAGE_KEY.STATISTICS, JSON.stringify(value));

  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  it('keeps the last ten matches of each game', () => {
    for (let players = 1; players <= 12; players++) {
      recordMatch('farm', { winner: false, players });
    }
    recordMatch('arena', WIN);

    expect(getGameStatistics('farm').map(({ players }) => players)).toEqual([
      3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
    expect(getGameStatistics('arena')).toMatchObject([WIN]);
    expect(getGameStatistics('other')).toEqual([]);
  });

  it('announces changes', () => {
    const listener = vi.fn();
    window.addEventListener(STATISTICS_CHANGED_EVENT, listener);

    recordMatch('farm', WIN);
    clearAllStatistics();
    window.removeEventListener(STATISTICS_CHANGED_EVENT, listener);

    expect(listener).toHaveBeenCalledTimes(2);
    expect(getGameStatistics('farm')).toEqual([]);
  });

  it('drops damaged records', () => {
    const match = { ...WIN, id: 'a', timestamp: 1 };
    store({
      version: 1,
      games: {
        farm: [
          match,
          null,
          { ...match, id: '' },
          { ...match, players: 0 },
          { ...match, winner: 'yes' },
          { ...match, durationMs: -1 },
          { ...match, autoWin: 1 },
        ],
        arena: 'broken',
      },
    });

    expect(getGameStatistics('farm')).toEqual([match]);
    expect(getGameStatistics('arena')).toEqual([]);
  });

  it.each([{ version: 2, games: {} }, { version: 1, games: [] }, null, '{'])(
    'starts over from unusable data: %j',
    value => {
      store(value);
      expect(getGameStatistics('farm')).toEqual([]);
    }
  );

  it('survives unavailable storage', () => {
    const fail = () => {
      throw new Error('Denied');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(fail);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(fail);
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(fail);

    expect(getGameStatistics('farm')).toEqual([]);
    expect(recordMatch('farm', WIN)).toBeNull();
    expect(clearAllStatistics()).toBe(false);
  });
});
