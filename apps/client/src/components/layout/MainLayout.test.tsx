import { ROOM_STATES } from '@game/shared/constants';
import { act, screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';

import { useGamesStore } from '../../store/index.js';
import { enterRoom, FARM, renderAt, resetApp, t } from '../../test/harness.js';

import { MainLayout } from './MainLayout.js';

vi.mock('@mysamyr/react', async importOriginal => ({
  ...(await importOriginal<object>()),
  ...(await import('../../test/session.js')).sessionHooks,
}));

beforeEach(resetApp);

const chat = () => screen.queryByRole('button', { name: t.chat.open(0) });
const open = (route: string) =>
  renderAt(
    route,
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="*" element={<p>Page</p>} />
      </Route>
    </Routes>
  );

it('shows the chat once you are in a room of the open game', () => {
  open('/farm');
  expect(screen.getByText('Page')).toBeTruthy();
  expect(chat()).toBeNull();

  act(() => void enterRoom({ state: ROOM_STATES.IDLE }));

  expect(chat()).toBeTruthy();
});

it.each(['/', '/arena'])('hides the chat on %s', route => {
  enterRoom();
  open(route);
  expect(chat()).toBeNull();
});

it('has no chat for single-player games', () => {
  useGamesStore.setState({
    games: [{ ...FARM, mode: 'single-player' }],
  });
  enterRoom();
  open('/farm');
  expect(chat()).toBeNull();
});
