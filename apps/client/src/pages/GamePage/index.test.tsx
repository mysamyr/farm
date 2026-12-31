import { useRoomsStore } from '@game/client-core/store';
import { GameId } from '@game/shared/constants';
import { screen } from '@testing-library/react';
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';

import '../../bootstrap.js';
import { gameRegistry } from '../../games/registry.js';
import {
  createRoom,
  enterRoom,
  path,
  renderAt,
  resetApp,
} from '../../test/harness.js';

import GamePage from './index.js';

vi.mock('@mysamyr/react', async importOriginal => ({
  ...(await importOriginal<object>()),
  ...(await import('../../test/session.js')).sessionHooks,
}));

beforeAll(async () => {
  for (const id of Object.values(GameId)) await gameRegistry.loadConfig(id);
});
beforeEach(resetApp);
const open = (route = '/farm') => renderAt(route, <GamePage />);

it('redirects from unknown and single-player games', () => {
  open('/chess');
  expect(path()).toBe('/');
  open('/shikaku');
  expect(path()).toBe('/shikaku/play');
});
function list(overrides: Parameters<typeof createRoom>[0] = {}): void {
  useRoomsStore.setState({ rooms: [createRoom(overrides)] });
  open();
}

it('shows only rooms of this game', () => {
  list({ game: GameId.arena });
  expect(screen.queryByText('Barn')).toBeNull();
});

it('lists the other rooms beside the one you are in', () => {
  const mine = enterRoom();
  const other = createRoom({ id: 'other', name: 'Mill' });
  useRoomsStore.setState({ rooms: [mine, other] });
  open();

  expect(screen.getByText('Mill')).toBeTruthy();
  // Your own room is shown only as the active one, where it can be renamed.
  expect(screen.getByDisplayValue('Barn')).toBeTruthy();
  expect(screen.queryByText('Barn')).toBeNull();
});
