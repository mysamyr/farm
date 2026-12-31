import { LanguageCode } from '@game/client-core/constants';
import { useLanguageStore, useModalStore } from '@game/client-core/store';
import { EVENTS, GameId, ROOM_STATES } from '@game/shared/constants';
import { fireEvent, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { fakeSocket } from '../../../../../test/fake-socket.js';
import '../../bootstrap.js';
import { Theme } from '../../constants/index.js';
import { gameRegistry } from '../../games/registry.js';
import { useThemeStore } from '../../store/index.js';
import {
  BEN,
  enterRoom,
  ME,
  path,
  renderAt,
  resetApp,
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

  it('switches the theme and the language', () => {
    openMenu();

    fireEvent.click(screen.getByTitle(h.toggleTheme));
    expect(useThemeStore.getState().theme).toBe(Theme.DARK);

    fireEvent.click(screen.getByTitle(h.changeLanguage));
    fireEvent.click(screen.getAllByRole('menuitem').at(-1)!);
    const { language, translation } = useLanguageStore.getState();
    expect(language).not.toBe(LanguageCode.EN);
    expect(translation).not.toBe(t);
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
