import type { CellPosition, Rectangle } from '../../../types/index.js';
import { rectangleBetween } from '../../game/model/rules.js';

interface InteractionOptions {
  canInteract: () => boolean;
  isRectanglePlayable: (rectangle: Rectangle) => boolean;
  onPreview: (rectangle: Rectangle | null) => void;
  onCommit: (rectangle: Rectangle) => void;
}

export function bindBoardInteraction(
  board: HTMLElement,
  { canInteract, isRectanglePlayable, onPreview, onCommit }: InteractionOptions
) {
  let drag: {
    start: CellPosition;
    rectangle: Rectangle;
    pointerId: number;
  } | null = null;
  const doc = board.ownerDocument;
  const win = doc.defaultView ?? window;

  function rectangleTo(event: PointerEvent, start: CellPosition | null) {
    const target = doc.elementFromPoint(event.clientX, event.clientY);
    const cell = target?.closest<HTMLElement>('[data-row][data-col]');
    if (!cell || !board.contains(cell)) return null;
    const end = {
      row: Number(cell.dataset.row),
      col: Number(cell.dataset.col),
    };
    const rectangle = rectangleBetween(start ?? end, end);
    return isRectanglePlayable(rectangle) ? rectangle : null;
  }

  function cancel(): void {
    if (!drag) return;
    const { pointerId } = drag;
    drag = null;
    if (board.hasPointerCapture(pointerId))
      board.releasePointerCapture(pointerId);
    onPreview(null);
  }

  function pointerDown(event: PointerEvent): void {
    if (drag || !event.isPrimary || event.button !== 0 || !canInteract())
      return;
    const rectangle = rectangleTo(event, null);
    if (!rectangle) return;
    event.preventDefault();
    drag = {
      start: { row: rectangle.top, col: rectangle.left },
      rectangle,
      pointerId: event.pointerId,
    };
    board.setPointerCapture(event.pointerId);
    onPreview(rectangle);
  }

  function pointerMove(event: PointerEvent): void {
    if (drag?.pointerId !== event.pointerId) return;
    const rectangle = rectangleTo(event, drag.start);
    if (!rectangle) return;
    drag.rectangle = rectangle;
    onPreview(rectangle);
  }

  function pointerUp(event: PointerEvent): void {
    if (drag?.pointerId !== event.pointerId) return;
    const rectangle = rectangleTo(event, drag.start) ?? drag.rectangle;
    cancel();
    if (canInteract()) onCommit(rectangle);
  }

  function pointerCancel(event: PointerEvent): void {
    if (drag?.pointerId === event.pointerId) cancel();
  }

  board.addEventListener('pointerdown', pointerDown);
  board.addEventListener('pointermove', pointerMove);
  board.addEventListener('pointerup', pointerUp);
  board.addEventListener('pointercancel', pointerCancel);
  board.addEventListener('lostpointercapture', pointerCancel);
  win.addEventListener('blur', cancel);

  function dispose(): void {
    cancel();
    board.removeEventListener('pointerdown', pointerDown);
    board.removeEventListener('pointermove', pointerMove);
    board.removeEventListener('pointerup', pointerUp);
    board.removeEventListener('pointercancel', pointerCancel);
    board.removeEventListener('lostpointercapture', pointerCancel);
    win.removeEventListener('blur', cancel);
  }

  return { dispose };
}
