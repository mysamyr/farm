import { LanguageCode } from '@game/client-core/constants';
import {
  useLanguageStore,
  useModalStore,
  useSnackbarStore,
} from '@game/client-core/store';
import { EVENTS, GameId, ROOM_STATES } from '@game/shared/constants';
import { act, fireEvent, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { fakeSocket } from '../../../../../test/fake-socket.js';
import '../../bootstrap.js';
import { LOCAL_STORAGE_KEY, Theme } from '../../constants/index.js';
import { gameRegistry } from '../../games/registry.js';
import { useThemeStore } from '../../store/index.js';
import {
  BEN,
  enterRoom,
  ME,
  path,
  renderAt,
  resetApp,
  signIn,
  signOut,
  snackbar,
  t,
} from '../../test/harness.js';
import { session } from '../../test/session.js';
import SiteRulesModal from '../modals/SiteRulesModal.js';
import StatisticsModal from '../modals/StatisticsModal.js';

import { Header } from './Header.js';

vi.mock('@mysamyr/react', async importOriginal => ({
  ...(await importOriginal<object>()),
  ...(await import('../../test/session.js')).sessionHooks,
}));

beforeAll(() => gameRegistry.loadConfig(GameId.farm));
beforeEach(resetApp);

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const query = (name: string | RegExp) => screen.queryByRole('button', { name });

describe('Header', () => {
  const h = t.header;
  function openMenu(route = '/'): void {
    renderAt(route, <Header />);
    fireEvent.click(screen.getByTitle(h.openMenu));
  }
  const modal = () => useModalStore.getState().modal?.component;

  it('offers visitors to sign in', () => {
    signOut();
    openMenu();

    expect(query(new RegExp(h.signOut))).toBeNull();
    expect(query(t.statistics.navigationLabel)).toBeNull();
    expect(screen.queryByText(h.online(0))).toBeNull();
    click(h.signUp);
    expect(path()).toBe('/sign-up');
    click(h.signIn);
    expect(path()).toBe('/sign-in');
  });

  it('opens the modals', () => {
    openMenu();

    fireEvent.click(screen.getByTitle(t.statistics.navigationLabel));
    expect(modal()).toBe(StatisticsModal);
    fireEvent.click(screen.getByTitle(h.showRules));
    expect(modal()).toBe(SiteRulesModal);
  });

  it('shows the rules of the open game', () => {
    openMenu('/farm');
    fireEvent.click(screen.getByTitle(h.showRules));
    expect(modal()).toBe(gameRegistry.get(GameId.farm).HelpModal);
  });

  const storedPreferences = () =>
    JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY.GUEST_PREFERENCES) ?? 'null') as unknown;
  const patchBodies = (fetch: ReturnType<typeof vi.fn>) =>
    fetch.mock.calls.map(([, init]) => (init as RequestInit).body);
  /** A fetch whose responses are released one by one by the test. */
  function deferredFetch() {
    const responses: ((response: Response) => void)[] = [];
    const fetch = vi.fn(
      () => new Promise<Response>(resolve => responses.push(resolve))
    );
    vi.stubGlobal('fetch', fetch);
    const respond = (status: number) =>
      act(async () => {
        responses.shift()!(new Response(null, { status }));
        await Promise.resolve();
      });
    return { fetch, respond };
  }

  it('keeps visitor preferences on this device', () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    signOut();
    openMenu();

    fireEvent.click(screen.getByTitle(h.toggleTheme));
    expect(useThemeStore.getState().theme).toBe(Theme.DARK);

    fireEvent.click(screen.getByTitle(h.changeLanguage));
    fireEvent.click(screen.getAllByRole('menuitem').at(-1)!);
    const { language, translation } = useLanguageStore.getState();
    expect(language).toBe(LanguageCode.UA);
    expect(translation).not.toBe(t);
    expect(fetch).not.toHaveBeenCalled();
    expect(storedPreferences()).toEqual({ language: LanguageCode.UA, theme: Theme.DARK });
  });

  it('applies signed-in preferences at once and saves each to the account', async () => {
    const { fetch, respond } = deferredFetch();
    openMenu();
    const themeButton = screen.getByTitle(h.toggleTheme);

    fireEvent.click(themeButton);
    fireEvent.click(screen.getByTitle(h.changeLanguage));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Українська' }));

    expect(useThemeStore.getState().theme).toBe(Theme.DARK);
    expect(useLanguageStore.getState().language).toBe(LanguageCode.UA);
    expect(themeButton.getAttribute('aria-busy')).toBe('true');
    expect(fetch.mock.calls).toEqual([
      ['/api/profile/preferences', expect.objectContaining({ method: 'PATCH', body: '{"theme":"dark"}' })],
      ['/api/profile/preferences', expect.objectContaining({ method: 'PATCH', body: '{"language":"ua"}' })],
    ]);

    await respond(204);
    await respond(204);
    expect(themeButton.getAttribute('aria-busy')).toBe('false');
    expect(localStorage).toHaveLength(0);
  });

  it('saves the latest choice after a save in progress', async () => {
    const { fetch, respond } = deferredFetch();
    openMenu();

    const toggle = () => fireEvent.click(screen.getByTitle(h.toggleTheme));
    toggle();
    toggle();
    toggle();
    expect(useThemeStore.getState().theme).toBe(Theme.DARK);
    expect(patchBodies(fetch)).toEqual(['{"theme":"dark"}']);

    await respond(204);
    expect(patchBodies(fetch)).toEqual(['{"theme":"dark"}']);

    toggle();
    toggle();
    await respond(204);
    expect(patchBodies(fetch)).toEqual(['{"theme":"dark"}', '{"theme":"light"}', '{"theme":"dark"}']);
    await respond(204);
    expect(useThemeStore.getState().theme).toBe(Theme.DARK);
  });

  it('restores the last saved value when a save fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { respond } = deferredFetch();
    openMenu();

    fireEvent.click(screen.getByTitle(h.toggleTheme));
    expect(useThemeStore.getState().theme).toBe(Theme.DARK);
    await respond(500);

    expect(snackbar()).toBe(t.errors.savePreferencesFailed);
    expect(useThemeStore.getState().theme).toBe(Theme.LIGHT);
  });

  it('ignores saves that finish after the account changed', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { respond } = deferredFetch();
    const { rerender } = renderAt('/', <Header />);
    fireEvent.click(screen.getByTitle(h.openMenu));
    fireEvent.click(screen.getByTitle(h.toggleTheme));

    signIn('Ben', 'ben');
    rerender(
      <MemoryRouter>
        <Header />
      </MemoryRouter>
    );
    await respond(500);

    expect(snackbar()).toBe(useSnackbarStore.getInitialState().message);
    expect(useThemeStore.getState().theme).toBe(Theme.DARK);
  });

  it('leaves the room before signing out', async () => {
    enterRoom();
    openMenu('/farm');

    click(new RegExp(h.signOut));

    expect(fakeSocket.sent(EVENTS.ROOM_LEAVE)).toEqual([{ roomId: 'room' }]);
    expect(path()).toBe('/');
    await vi.waitFor(() => expect(session.signOut).toHaveBeenCalledOnce());
  });

  it('reports a failed sign-out', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    session.signOut.mockRejectedValue(new Error('Offline'));
    openMenu();

    click(new RegExp(h.signOut));

    await vi.waitFor(() => expect(snackbar()).toBe(t.errors.signOutFailed));
  });

  describe('during a game', () => {
    const lobby = new RegExp(t.inGame.lobby);
    const rematch = new RegExp(t.postGame.rematch);
    const leave = t.roomButton.leaveRoom;

    it('lets the owner restart it or return to the lobby', () => {
      enterRoom({ state: ROOM_STATES.RUNNING, spectators: [BEN] });
      openMenu('/farm/play');

      expect(screen.getByLabelText(h.spectators(1))).toBeTruthy();
      expect(button(new RegExp(h.signOut))).toHaveProperty('disabled', true);
      click(rematch);
      expect(fakeSocket.sent(EVENTS.GAME_REMATCH)).toHaveLength(1);
      click(lobby);
      expect(fakeSocket.sent(EVENTS.GAME_RETURN_TO_LOBBY)).toHaveLength(0);
      const { props } = useModalStore.getState().modal!;
      (props as { onConfirm: () => void }).onConfirm();
      expect(fakeSocket.sent(EVENTS.GAME_RETURN_TO_LOBBY)).toHaveLength(1);
    });

    it('asks before leaving', () => {
      enterRoom({ state: ROOM_STATES.RUNNING, ownerId: 'ben' });
      const confirm = vi.fn(() => false);
      vi.stubGlobal('confirm', confirm);
      openMenu('/farm/play');

      expect(query(lobby)).toBeNull();
      click(leave);
      expect(fakeSocket.sent(EVENTS.ROOM_LEAVE)).toHaveLength(0);
      confirm.mockReturnValue(true);
      click(leave);
      expect(fakeSocket.sent(EVENTS.ROOM_LEAVE)).toHaveLength(1);
    });

    it('lets spectators only leave', () => {
      enterRoom({
        state: ROOM_STATES.RUNNING,
        players: [BEN],
        spectators: [ME],
      });
      openMenu('/farm/play');

      expect(query(rematch)).toBeNull();
      expect(button(leave)).toBeTruthy();
    });
  });
});
