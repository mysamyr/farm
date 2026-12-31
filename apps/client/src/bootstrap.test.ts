import { GameId } from '@game/shared/constants';
import { beforeEach, expect, it, vi } from 'vitest';
let registry: (typeof import('./games/registry.js'))['gameRegistry'];

beforeEach(async () => {
  vi.resetModules();
  registry = (await import('./games/registry.js')).gameRegistry;
});

it('has a loader for every game', async () => {
  await import('./bootstrap.js');

  for (const id of Object.values(GameId)) {
    expect((await registry.loadConfig(id)).id).toBe(id);
  }
});
