import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { useServerCountdown } from './index.js';

it('counts down whole seconds', () => {
  vi.useFakeTimers({ now: 0 });
  const { result, rerender } = renderHook(useServerCountdown, {
    initialProps: 2000,
  });
  expect(result.current).toBe(2);
  act(() => void vi.advanceTimersByTime(1250));
  expect(result.current).toBe(1);
  act(() => void vi.advanceTimersByTime(5000));
  expect(result.current).toBe(0);
  rerender(0);
  expect(result.current).toBe(0);
});
