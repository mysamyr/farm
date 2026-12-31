import { GameId } from '@game/shared/constants';
import { vi } from 'vitest';

import type { Prisma } from '../generated/prisma/client.js';

const disabledGames = new Set<string>();

/** Every game is enabled unless a test turns it off. */
export function setGameEnabled(gameId: GameId, enabled: boolean): void {
  if (enabled) disabledGames.delete(gameId);
  else disabledGames.add(gameId);
}

export function resetGames(): void {
  disabledGames.clear();
  prisma.multiplayerMatch.create.mockClear();
  prisma.$transaction.mockClear();
}

const isEnabled = (id: string) => !disabledGames.has(id);

/** In-memory stand-in for the Prisma client in socket tests. */
export const prisma = {
  multiplayerMatch: {
    create: vi.fn((_args: Prisma.MultiplayerMatchCreateArgs) =>
      Promise.resolve()
    ),
  },
  multiplayerMatchResult: {
    findMany: () => Promise.resolve([]),
    count: () => Promise.resolve(0),
  },
  $transaction: vi.fn((operations: Promise<unknown>[]) =>
    Promise.all(operations)
  ),
  game: {
    findUnique: ({ where }: { where: { id: string } }) =>
      Promise.resolve(
        Object.values(GameId).includes(where.id as GameId)
          ? { enabled: isEnabled(where.id) }
          : null
      ),
    findMany: () =>
      Promise.resolve(
        Object.values(GameId)
          .filter(isEnabled)
          .map(id => ({ id }))
      ),
  },
};
