import { GameId } from '@game/shared/constants';
import { describe, expect, it } from 'vitest';

import { gameRegistry } from './index.js';

describe('gameRegistry', () => {
  it('lists every game, but only runs multiplayer ones', () => {
    expect(
      gameRegistry
        .getAllMetadata()
        .map(({ id }) => id)
        .toSorted()
    ).toEqual(Object.values(GameId).toSorted());
    expect(gameRegistry.getRegisteredGames().toSorted()).toEqual([
      GameId.arena,
      GameId.farm,
    ]);
    expect(gameRegistry.getAll()).toHaveLength(2);
    expect(() => gameRegistry.get(GameId.shikaku)).toThrow('not registered');
  });

  it('rejects duplicates and metadata that does not match the module', () => {
    const farm = gameRegistry.get(GameId.farm);

    expect(() => gameRegistry.register(farm)).toThrow('duplicate');
    expect(() =>
      gameRegistry.register({ ...farm, gameId: GameId.arena })
    ).toThrow('Invalid multiplayer registration');
    expect(() =>
      gameRegistry.register({
        ...farm,
        config: { ...farm.config, maxPlayers: 99 },
      })
    ).toThrow('Invalid multiplayer registration');
    expect(() =>
      gameRegistry.registerSinglePlayer({ metadata: farm.metadata as never })
    ).toThrow('single-player metadata');
  });
});
