import { GAME_WIN_EVENT } from '@game/client-core/constants';
import { act, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { t } from '../../test/harness.js';

import { WinningAnimation } from './WinningAnimation.js';

it('celebrates a win', () => {
  render(<WinningAnimation />);
  expect(screen.queryByText(new RegExp(t.youWin))).toBeNull();
  act(() => void window.dispatchEvent(new Event(GAME_WIN_EVENT)));
  expect(screen.getByText(new RegExp(t.youWin))).toBeTruthy();
});
