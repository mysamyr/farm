import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { t } from '../../test/harness.js';

import { Snackbar } from './Snackbar.js';

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));

it('dismisses the snackbar', () => {
  const onClose = vi.fn();
  render(<Snackbar message="Saved" onClose={onClose} />);

  expect(screen.getByRole('status').textContent).toBe('Saved');
  click(t.close);
  expect(onClose).toHaveBeenCalledOnce();
});
