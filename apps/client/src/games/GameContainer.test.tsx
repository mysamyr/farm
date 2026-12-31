import type { ComponentType } from 'react';

import { GameId, ROOM_STATES } from '@game/shared/constants';
import { act, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useConnectionStore } from '../store/index.js';
import { enterRoom, path, renderAt, resetApp } from '../test/harness.js';

import { GameContainer } from './GameContainer.js';
import { gameRegistry } from './registry.js';

function register(id: GameId, mode: string, GameboardPage: ComponentType) {
  gameRegistry.registerLoader(id, () =>
    Promise.resolve({ id, mode, GameboardPage } as never)
  );
}
register(GameId.farm, 'multiplayer', () => <p>Farm board</p>);
register(GameId.shikaku, 'single-player', () => <p>Puzzle</p>);
register(GameId.arena, 'multiplayer', () => {
  throw new Error('Broken board');
});

beforeEach(resetApp);

async function open(gameId: GameId): Promise<void> {
  renderAt(`/${gameId}/play`, <GameContainer gameId={gameId} />);
  await act(() => gameRegistry.loadConfig(gameId).then(() => {}));
}

describe('multiplayer games', () => {
  it('renders the board of a running game', async () => {
    enterRoom({ state: ROOM_STATES.RUNNING });
    await open(GameId.farm);
    expect(await screen.findByText('Farm board')).toBeTruthy();
  });

  it('waits for the rejoin before giving up', async () => {
    await open(GameId.farm);
    expect(path()).toBe('/farm/play');

    act(() => useConnectionStore.getState().setRejoinSettled(true));
    expect(path()).toBe('/farm');
  });

  it('returns to the game page while the room is idle', async () => {
    enterRoom();
    await open(GameId.farm);
    expect(path()).toBe('/farm');
  });

  it('contains a crash of the board', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    enterRoom({ game: GameId.arena, state: ROOM_STATES.RUNNING });
    await open(GameId.arena);
    expect(await screen.findByText('Broken board')).toBeTruthy();
  });
});

it('starts a single-player game without a room', async () => {
  await open(GameId.shikaku);
  expect(await screen.findByText('Puzzle')).toBeTruthy();
});
