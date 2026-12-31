import type { ReactNode } from 'react';

import { useModalStore, useSnackbarStore } from '@game/client-core/store';
import { LanguageCode, Theme } from '@game/shared/constants';
import { act, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import App from './App.js';
import './bootstrap.js';
import { ChangeNameModal, StatisticsModal } from './components/index.js';
import { useGamesStore } from './store/index.js';
import { resetApp, signOut } from './test/harness.js';
import { session } from './test/session.js';

vi.mock('@mysamyr/react', async importOriginal => ({
  ...(await importOriginal<object>()),
  ...(await import('./test/session.js')).sessionHooks,
  AuthProvider: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('@mysamyr/ui', async importOriginal => ({
  ...(await importOriginal<object>()),
  AuthNotifications: () => null,
  SignIn: () => 'Sign-in form',
  useTranslation: () => ({ t: { loading: 'Loading' } }),
}));

const profile = {
  id: 'user',
  username: 'Anna' as string | null,
  language: LanguageCode.EN,
  theme: Theme.LIGHT,
};

beforeEach(() => {
  resetApp();
  signOut();
  profile.username = 'Anna';
  vi.stubGlobal('fetch', (url: string) =>
    Promise.resolve(
      Response.json(
        url === '/api/profile'
          ? profile
          : url === '/api/profile/favorites'
            ? { gameIds: [] }
          : url.startsWith('/api/profile/statistics')
            ? { items: [], total: 0, page: 1, limit: 1 }
            : []
      )
    )
  );
});

async function open(path: string): Promise<void> {
  window.history.replaceState(null, '', path);
  render(<App />);
  // Let the profile and the game config load.
  await act(() => new Promise(resolve => setTimeout(resolve)));
}
const path = () => window.location.pathname;

it('opens the catalog for unknown paths', async () => {
  await open('/nowhere/at/all');
  expect(path()).toBe('/');
});

it('sends visitors from multiplayer games to sign in', async () => {
  await open('/farm');
  expect(path()).toBe('/sign-in');
  expect(screen.getByText('Sign-in form')).toBeTruthy();
});

it('applies the accent colour of the open game', async () => {
  session.user = { id: 'user' };
  await open('/farm');
  expect(path()).toBe('/farm');
  expect(document.documentElement.dataset.accent).toBe('orange');
});

it('asks new users for a name until they have one', async () => {
  profile.username = null;
  session.user = { id: 'user' };
  await open('/');
  expect(useModalStore.getState().modal).toMatchObject({
    component: ChangeNameModal,
    closeOnNavigate: false,
  });
});

it('reports catalog problems', async () => {
  vi.stubGlobal('fetch', () => new Promise(() => {}));
  useGamesStore.setState({ games: [], loading: true });
  await open('/');
  expect(screen.getByText('Loading...')).toBeTruthy();

  act(() => useGamesStore.getState().setError('Offline'));
  expect(screen.getByText(/Offline/)).toBeTruthy();
});

it('shows snackbar messages', async () => {
  await open('/');
  act(() => useSnackbarStore.getState().showSnackbar('Saved'));
  expect(screen.getByText('Saved')).toBeTruthy();
});

it('waits for the account preferences and declares the page language', async () => {
  let respond = (_: Response) => {};
  vi.stubGlobal('fetch', (url: string) =>
    url === '/api/profile'
      ? new Promise<Response>(resolve => (respond = resolve))
      : Promise.resolve(
          Response.json(url === '/api/profile/favorites' ? { gameIds: [] } : [])
        )
  );
  session.user = { id: 'user' };
  await open('/');
  expect(screen.getByText('Loading...')).toBeTruthy();
  expect(document.documentElement.lang).toBe('en');

  await act(async () => {
    respond(Response.json({ ...profile, language: LanguageCode.UA, theme: Theme.DARK }));
    await new Promise(resolve => setTimeout(resolve));
  });
  expect(screen.queryByText('Loading...')).toBeNull();
  expect(document.documentElement.lang).toBe('uk');
  expect(document.documentElement.dataset.theme).toBe('dark');
});

it('names the tab after the open game', async () => {
  await open('/shikaku/play');
  expect(document.title).toBe('Shikaku · Game Hub');

  act(() => {
    window.history.pushState(null, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  expect(document.title).toBe('Game Hub');
});

it('closes the statistics after signing out', async () => {
  session.user = { id: 'user' };
  const { rerender } = render(<App />);
  await act(() => new Promise(resolve => setTimeout(resolve)));
  act(() => useModalStore.getState().showModal({ component: StatisticsModal }));

  signOut();
  rerender(<App />);
  expect(useModalStore.getState().modal).toBeNull();
});
