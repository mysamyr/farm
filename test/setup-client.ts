import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

import {
  useIdentityStore,
  useLanguageStore,
  useModalStore,
  useRoomsStore,
  useSnackbarStore,
} from '@game/client-core/store';

import { fakeSocket } from './fake-socket.js';

vi.mock('socket.io-client', async () => {
  const { fakeSocket } = await import('./fake-socket.js');
  return { io: () => fakeSocket };
});

const stores = [
  useIdentityStore,
  useLanguageStore,
  useModalStore,
  useRoomsStore,
  useSnackbarStore,
];

beforeEach(() => {
  // jsdom does not implement matchMedia.
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  fakeSocket.reset();
  for (const store of stores) {
    (store.setState as (state: unknown, replace: true) => void)(
      store.getInitialState(),
      true
    );
  }
});
