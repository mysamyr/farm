import { ROOM_STATES } from '@game/shared/constants';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BEN, enterRoom, ME, resetApp } from '../test/harness.js';
import { getGameStatistics, recordMatch } from '../utils/index.js';

import { useGameStatistics, useGameStatisticsRecorder } from './index.js';

beforeEach(resetApp);

describe('statistics', () => {
  it('follows changes in this tab and in others', () => {
    const { result } = renderHook(() => useGameStatistics('farm'));
    expect(result.current).toEqual([]);

    act(() => void recordMatch('farm', { winner: true, players: 2 }));
    expect(result.current).toHaveLength(1);

    localStorage.clear();
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'farm:statistics',
          storageArea: localStorage,
        })
      );
    });
    expect(result.current).toEqual([]);
  });

  function finish(before: object, after: object): void {
    enterRoom({ state: ROOM_STATES.RUNNING, ...before });
    renderHook(() => useGameStatisticsRecorder());
    act(() => void enterRoom({ state: ROOM_STATES.FINISHED, ...after }));
  }

  it('records a finished match with its duration', () => {
    vi.useFakeTimers({ now: 10_000 });
    finish({ startedAt: 4_000 }, { winner: 'me' });

    expect(getGameStatistics('farm')).toMatchObject([
      { winner: true, players: 2, autoWin: false, durationMs: 6_000 },
    ]);
  });

  it('marks a win by default when others left', () => {
    finish({}, { players: [ME], winner: 'me' });
    expect(getGameStatistics('farm')).toMatchObject([
      { players: 2, autoWin: true },
    ]);
  });

  it.each<[string, object, object]>([
    ['a spectator', { players: [BEN] }, { players: [BEN], winner: 'ben' }],
    ['a match without a winner', {}, {}],
    ['another room', { id: 'other' }, { winner: 'me' }],
    [
      'a match seen only after it ended',
      { state: 'finished' },
      { winner: 'me' },
    ],
  ])('records nothing for %s', (_name, before, after) => {
    finish(before, after);
    expect(getGameStatistics('farm')).toEqual([]);
  });
});
