import type { GameConfig } from '@game/client-core/types';
import { GameId } from '@game/shared/constants';
import { beforeEach, expect, it, vi } from 'vitest';

const config = { id: GameId.farm } as GameConfig;
let registry: (typeof import('./registry.js'))['gameRegistry'];

beforeEach(async () => {
  vi.resetModules();
  registry = (await import('./registry.js')).gameRegistry;
});

it('loads a config once, even for simultaneous requests', async () => {
  const loader = vi.fn(() => Promise.resolve({ default: config }));
  registry.registerLoader(GameId.farm, loader);
  expect(registry.hasLoader(GameId.farm)).toBe(true);
  expect(registry.isLoaded(GameId.farm)).toBe(false);

  const loads = [
    registry.loadConfig(GameId.farm),
    registry.loadConfig(GameId.farm),
  ];

  await expect(Promise.all(loads)).resolves.toEqual([config, config]);
  await registry.loadConfig(GameId.farm);
  expect(loader).toHaveBeenCalledOnce();
  expect(registry.get(GameId.farm)).toBe(config);
  expect(registry.getLoadedGames()).toEqual([GameId.farm]);
});

it('retries after a failed load', async () => {
  const loader = vi
    .fn<() => Promise<GameConfig>>()
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce(config);
  registry.registerLoader(GameId.farm, loader);

  await expect(registry.loadConfig(GameId.farm)).rejects.toThrow('Offline');
  await expect(registry.loadConfig(GameId.farm)).resolves.toBe(config);
});

it('rejects unknown, mismatched and unloaded games', async () => {
  await expect(registry.loadConfig(GameId.farm)).rejects.toThrow('No loader');
  registry.registerLoader(GameId.arena, () => Promise.resolve(config));
  await expect(registry.loadConfig(GameId.arena)).rejects.toThrow(
    'loaded config for "farm"'
  );
  expect(() => registry.get(GameId.arena)).toThrow('not loaded');
});

it('reuses the lazy gameboard', () => {
  expect(registry.getLazyGameboard(GameId.farm)).toBe(
    registry.getLazyGameboard(GameId.farm)
  );
});
