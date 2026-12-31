import { vi } from 'vitest';

/**
 * jsdom has no layout or pointer capture, so cells are looked up by treating
 * pointer coordinates as `x = column`, `y = row`.
 */
export function stubBoardPointer(): void {
  document.elementFromPoint = (x, y) =>
    document.querySelector(`[data-row="${y}"][data-col="${x}"]`);
  Object.assign(HTMLElement.prototype, {
    setPointerCapture: vi.fn(),
    releasePointerCapture: vi.fn(),
    hasPointerCapture: () => true,
  });
}
