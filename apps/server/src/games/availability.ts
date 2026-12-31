import type { GameId } from '@game/shared/constants';
import type { GameMetadata } from '@game/shared/types';
import type { RequestHandler } from 'express';

import { prisma } from '../services/db.js';

import { gameRegistry } from './registry.js';

// Availability lives in the `games` table, which is managed outside this app.
// A game without a row is unavailable.
export async function isGameEnabled(gameId: GameId): Promise<boolean> {
  const game = await prisma.game.findUnique({
    where: { id: gameId },
    select: { enabled: true },
  });
  return game?.enabled === true;
}

export async function getAvailableGames(): Promise<GameMetadata[]> {
  const rows = await prisma.game.findMany({
    where: { enabled: true },
    select: { id: true },
  });
  const enabled = new Set(rows.map(({ id }) => id));
  return gameRegistry.getAllMetadata().filter(({ id }) => enabled.has(id));
}

/** Hides a game's API routes while the game is unavailable. */
export function requireEnabledGame(gameId: GameId): RequestHandler {
  return async (_req, res, next) => {
    if (await isGameEnabled(gameId)) {
      next();
      return;
    }
    res.status(404).json({ error: 'API endpoint not found' });
  };
}
