import type { GameId } from '@game/shared/constants';
import type { FavoriteGames } from '@game/shared/types';

import { isGameEnabled } from '../../games/availability.js';
import { gameRegistry } from '../../games/registry.js';
import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../services/db.js';

export async function getFavoriteGames(userId: string): Promise<FavoriteGames> {
  const gameIds = gameRegistry
    .getCatalogEntries()
    .map(({ metadata }) => metadata.id);
  const favorites = await prisma.userGameFavorite.findMany({
    where: { userId, game: { enabled: true }, gameId: { in: gameIds } },
    select: { gameId: true },
  });
  const favoriteIds = new Set(favorites.map(({ gameId }) => gameId));
  return { gameIds: gameIds.filter(gameId => favoriteIds.has(gameId)) };
}

export async function addFavoriteGame(
  userId: string,
  gameId: GameId
): Promise<boolean> {
  if (!(await isGameEnabled(gameId))) return false;
  try {
    await prisma.userGameFavorite.upsert({
      where: { userId_gameId: { userId, gameId } },
      create: { userId, gameId },
      update: {},
    });
    return true;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2003' &&
      !(await isGameEnabled(gameId))
    )
      return false;
    throw error;
  }
}

export async function removeFavoriteGame(
  userId: string,
  gameId: GameId
): Promise<void> {
  await prisma.userGameFavorite.deleteMany({ where: { userId, gameId } });
}
