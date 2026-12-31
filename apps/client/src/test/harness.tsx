import type { ReactElement } from 'react';

import {
  useIdentityStore,
  useLanguageStore,
  useRoomsStore,
  useSnackbarStore,
} from '@game/client-core/store';
import { GameColor, GameId, ROOM_STATES } from '@game/shared/constants';
import type { BaseRoom, GameMetadata } from '@game/shared/types';
import { render } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';

import {
  useChatStore,
  useConnectionStore,
  useFavoritesStore,
  useGamesStore,
  useProfileStore,
  useThemeStore,
} from '../store/index.js';

import { session } from './session.js';

export const FARM: GameMetadata = {
  id: GameId.farm,
  name: 'Farm',
  color: GameColor.orange,
  mode: 'multiplayer',
  minPlayers: 2,
  maxPlayers: 4,
};
export const ARENA: GameMetadata = { ...FARM, id: GameId.arena, name: 'Arena' };
export const SHIKAKU: GameMetadata = {
  id: GameId.shikaku,
  name: 'Shikaku',
  color: GameColor.teal,
  mode: 'single-player',
};

export const t = useLanguageStore.getInitialState().translation;

/** Loads the catalog and signs in as "Anna", connected as socket `me`. */
export function resetApp(): void {
  useChatStore.setState(useChatStore.getInitialState(), true);
  useConnectionStore.setState(useConnectionStore.getInitialState(), true);
  useThemeStore.setState(useThemeStore.getInitialState(), true);
  useFavoritesStore.setState(useFavoritesStore.getInitialState(), true);
  useProfileStore.setState(useProfileStore.getInitialState(), true);
  useGamesStore.setState({
    games: [FARM, ARENA, SHIKAKU],
    loading: false,
    error: null,
  });
  signIn();
  session.isLoaded = true;
  session.signOut.mockReset().mockResolvedValue();
}

export function signIn(username: string | null = 'Anna', id = 'user'): void {
  session.user = { id };
  useIdentityStore.setState({ identity: { id, username } });
}

export function signOut(): void {
  session.user = null;
  useIdentityStore.setState({ identity: null });
}

/** An idle farm room owned by "Ben" unless overridden. */
export function createRoom(overrides: Partial<BaseRoom> = {}): BaseRoom {
  return {
    id: 'room',
    name: 'Barn',
    ownerId: 'ben',
    game: GameId.farm,
    state: ROOM_STATES.IDLE,
    players: [{ id: 'ben', name: 'Ben' }],
    spectators: [],
    rules: {},
    blacklist: [],
    isProtected: false,
    ...overrides,
  };
}

export const ME = { id: 'me', name: 'Anna' };
export const BEN = { id: 'ben', name: 'Ben' };

export function enterRoom(overrides: Partial<BaseRoom> = {}): BaseRoom {
  const room = createRoom({ players: [ME, BEN], ownerId: 'me', ...overrides });
  useRoomsStore.setState({ currentRoom: room });
  return room;
}

export const currentRoom = () => useRoomsStore.getState().currentRoom;
export const snackbar = () => useSnackbarStore.getState().message;

let pathname = '';
/** Path of the router created by `renderAt`. */
export const path = () => pathname;

export function LocationProbe(): null {
  pathname = useLocation().pathname;
  return null;
}

export function renderAt(route: string, ui: ReactElement) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <LocationProbe />
      {ui}
    </MemoryRouter>
  );
}
