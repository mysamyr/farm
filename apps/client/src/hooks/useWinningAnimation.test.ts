import { GAME_WIN_EVENT } from '@game/client-core/constants';
import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { useWinningAnimation } from './index.js';

it('shows the winning animation for a while or until closed', () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useWinningAnimation());
  const win = () =>
    act(() => void window.dispatchEvent(new Event(GAME_WIN_EVENT)));

  win();
  expect(result.current.show).toBe(true);
  expect(result.current.confettiPieces.length).toBeGreaterThan(0);
  act(() => void vi.advanceTimersByTime(3000));
  expect(result.current).toMatchObject({ show: true, isExiting: true });
  act(() => void vi.advanceTimersByTime(500));
  expect(result.current.show).toBe(false);

  win();
  act(() => result.current.close());
  act(() => void vi.advanceTimersByTime(500));
  expect(result.current.show).toBe(false);
});
