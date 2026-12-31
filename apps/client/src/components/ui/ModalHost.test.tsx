import { useModalStore } from '@game/client-core/store';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { ModalHost } from './ModalHost.js';

it('keeps a modal on screen until its exit animation ends', () => {
  vi.useFakeTimers();
  render(<ModalHost />);
  act(() => {
    useModalStore.getState().showModal({
      component: ({ text }: { text: string }) => <p>{text}</p>,
      props: { text: 'Hello' },
    });
  });
  expect(screen.getByText('Hello')).toBeTruthy();

  fireEvent.keyDown(document, { key: 'Escape' });
  expect(useModalStore.getState().open).toBe(false);
  expect(screen.getByText('Hello')).toBeTruthy();
  act(() => void vi.advanceTimersByTime(1000));
  expect(screen.queryByText('Hello')).toBeNull();
});
