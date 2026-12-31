import type { ContextType } from 'react';

import { useIdentityStore, useLanguageStore, useRoomsStore } from '@game/client-core/store';
import { LanguageCode, Theme } from '@game/shared/constants';
import { AuthContext } from '@mysamyr/react';
import { act, render } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { fakeSocket } from '../../../../test/fake-socket.js';
import { LOCAL_STORAGE_KEY } from '../constants/index.js';
import { useThemeStore } from '../store/index.js';
import { createRoom, enterRoom, resetApp, signOut } from '../test/harness.js';
import { session } from '../test/session.js';

import { useIdentitySync } from './useIdentitySync.js';

vi.mock('@mysamyr/react', async importOriginal => ({
  ...(await importOriginal<object>()),
  ...(await import('../test/session.js')).sessionHooks,
}));

const PLAYER = { id: 'user', username: 'Anna' };
const PROFILE = { ...PLAYER, language: LanguageCode.UA, theme: Theme.DARK };
const mutateUser = vi.fn<() => Promise<void>>();
const fetch = vi.fn<typeof globalThis.fetch>();
const identity = () => useIdentityStore.getState().identity;

function Sync() {
  useIdentitySync();
  return null;
}
const app = () => (
  <AuthContext.Provider
    value={{ mutateUser } as unknown as ContextType<typeof AuthContext>}
  >
    <Sync />
  </AuthContext.Provider>
);
/** Lets pending requests finish and moves the clock. */
const advance = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  resetApp();
  signOut();
  mutateUser.mockReset().mockResolvedValue();
  fetch
    .mockReset()
    .mockImplementation(() => Promise.resolve(Response.json(PROFILE)));
  vi.stubGlobal('fetch', fetch);
});

it('stays offline while signed out', async () => {
  render(app());
  await advance();

  expect(fetch).not.toHaveBeenCalled();
  expect(fakeSocket.connect).not.toHaveBeenCalled();
});

it('connects after sign-in and clears everything after sign-out', async () => {
  localStorage.setItem(LOCAL_STORAGE_KEY.LEGACY_USERNAME, 'Old');
  session.user = { id: 'user' };
  const { rerender } = render(app());
  await advance();

  expect(identity()).toEqual(PLAYER);
  expect(useLanguageStore.getState().language).toBe(LanguageCode.UA);
  expect(useThemeStore.getState().theme).toBe(Theme.DARK);
  expect(fakeSocket.connect).toHaveBeenCalledOnce();
  expect(localStorage.getItem(LOCAL_STORAGE_KEY.LEGACY_USERNAME)).toBeNull();

  enterRoom();
  useRoomsStore.setState({ rooms: [createRoom()] });
  session.user = null;
  rerender(app());

  expect(identity()).toBeNull();
  // Visitors keep the appearance the account last used.
  expect(useLanguageStore.getState().language).toBe(LanguageCode.UA);
  expect(useThemeStore.getState().theme).toBe(Theme.DARK);
  expect(
    JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY.GUEST_PREFERENCES)!)
  ).toEqual({ language: LanguageCode.UA, theme: Theme.DARK });
  expect(fakeSocket.disconnect).toHaveBeenCalledOnce();
  expect(useRoomsStore.getState()).toMatchObject({
    rooms: [],
    currentRoom: null,
  });
});

it.each<[string, () => Promise<Response>]>([
  ['the request fails', () => Promise.reject(new Error('Offline'))],
  [
    'the profile is someone else’s',
    () => Promise.resolve(Response.json({ ...PROFILE, id: 'other' })),
  ],
])('checks the session and retries when %s', async (_name, response) => {
  fetch.mockImplementationOnce(response);
  session.user = { id: 'user' };
  render(app());
  await advance();

  expect(identity()).toBeNull();
  expect(mutateUser).toHaveBeenCalledOnce();

  await advance(5000);
  expect(identity()).toEqual(PLAYER);
});

it('reconnects after the server refuses the socket', async () => {
  session.user = { id: 'user' };
  render(app());
  await advance();

  // Socket.IO retries network errors itself.
  fakeSocket.receive('connect_error');
  expect(mutateUser).not.toHaveBeenCalled();

  fakeSocket.active = false;
  fakeSocket.receive('connect_error');
  expect(mutateUser).toHaveBeenCalledOnce();
  await advance(5000);
  expect(fakeSocket.connect).toHaveBeenCalledTimes(2);
});

it('does not retry after unmounting', async () => {
  fetch.mockRejectedValue(new Error('Offline'));
  session.user = { id: 'user' };
  const { unmount } = render(app());
  await advance();

  unmount();
  await advance(5000);

  expect(fetch).toHaveBeenCalledOnce();
});
