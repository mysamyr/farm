import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSidebarSwipe } from './index.js';

describe('useSidebarSwipe', () => {
  const onOpen = vi.fn();
  function touch(type: string, x = 0, y = 0): Event {
    const points = type === 'touchend' ? [] : [{ clientX: x, clientY: y }];
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(event, {
      touches: Object.assign(points, { item: (i: number) => points[i] }),
    });
    act(() => void document.body.dispatchEvent(event));
    return event;
  }
  const start = (enabled = true) =>
    renderHook(() => useSidebarSwipe({ enabled, onOpen })).result;

  beforeEach(() => onOpen.mockReset());

  it('opens after a long enough swipe from the edge', () => {
    const result = start();

    touch('touchstart', 1000);
    const move = touch('touchmove', 860);
    expect(move.defaultPrevented).toBe(true);
    expect(result.current).toMatchObject({ phase: 'dragging', progress: 0.5 });

    touch('touchend');
    expect(onOpen).toHaveBeenCalledOnce();
    expect(result.current.phase).toBe('settling');
    act(() => result.current.finishSettling());
    expect(result.current).toMatchObject({ phase: 'idle', progress: 0 });
  });

  it('settles closed after a short swipe', () => {
    const result = start();

    touch('touchstart', 1000);
    touch('touchmove', 950);
    touch('touchend');

    expect(onOpen).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({ phase: 'settling', progress: 0 });
  });

  it.each<[string, number, number, number]>([
    ['starts far from the edge', 500, 300, 0],
    ['is vertical', 1000, 980, 100],
    ['goes the other way', 900, 1000, 0],
  ])('ignores a touch that %s', (_name, from, to, y) => {
    const result = start();

    touch('touchstart', from);
    const move = touch('touchmove', to, y);
    touch('touchend');

    expect(move.defaultPrevented).toBe(false);
    expect(result.current.phase).toBe('idle');
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('does nothing while disabled', () => {
    start(false);
    touch('touchstart', 1000);
    touch('touchmove', 700);
    touch('touchend');
    expect(onOpen).not.toHaveBeenCalled();
  });
});
