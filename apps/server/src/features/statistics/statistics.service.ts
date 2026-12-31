import type { GameId } from '@game/shared/constants';
import type { BaseRoom, MatchRecord, StatisticsPage } from '@game/shared/types';

import { LogLevel } from '../../constants/index.js';
import { MatchOutcome } from '../../generated/prisma/client.js';
import { prisma } from '../../services/db.js';
import { log } from '../../services/logger.js';
import type { AppServer } from '../../types/index.js';
import { findPendingDisconnectBySocketId } from '../connection/connection.store.js';

const activeMatches = new WeakMap<
  BaseRoom,
  { startedAt: number; players: number; userIds: Set<string> }
>();
/** Latest in-flight match write per user, so reads right after a match see it. */
const pendingWrites = new Map<string, Promise<void>>();

function trackWrite(userIds: Iterable<string>, write: Promise<void>): void {
  for (const userId of userIds) {
    const chained = Promise.all([pendingWrites.get(userId), write]).then(
      () => undefined
    );
    pendingWrites.set(userId, chained);
    void chained.then(() => {
      if (pendingWrites.get(userId) === chained) pendingWrites.delete(userId);
    });
  }
}

function getPlayerUserId(io: AppServer, socketId: string): string | undefined {
  return (
    io.sockets.sockets.get(socketId)?.data.userId ??
    findPendingDisconnectBySocketId(socketId)
  );
}

export function trackMatchStart(
  io: AppServer,
  room: BaseRoom,
  startedAt: number
): void {
  activeMatches.delete(room);
  const userIds = new Set<string>();
  for (const { id } of room.players) {
    const userId = getPlayerUserId(io, id);
    if (!userId) {
      log(LogLevel.ERROR, 'statistics:player-unresolved', {
        roomId: room.id,
        socketId: id,
      });
      return;
    }
    userIds.add(userId);
  }
  activeMatches.set(room, { startedAt, players: room.players.length, userIds });
}

export function recordMatchFinish(
  io: AppServer,
  room: BaseRoom,
  autoWin: boolean
): void {
  const match = activeMatches.get(room);
  if (!match || !room.winner) return;
  activeMatches.delete(room);

  const winner = getPlayerUserId(io, room.winner);
  if (!winner || !match.userIds.has(winner)) {
    log(LogLevel.ERROR, 'statistics:winner-unresolved', {
      roomId: room.id,
      socketId: room.winner,
    });
    return;
  }

  const gameId = room.game;
  const finishedAt = Date.now();
  const write = prisma.multiplayerMatch
    .create({
      data: {
        gameId,
        finishedAt: new Date(finishedAt),
        durationMs: BigInt(Math.max(0, finishedAt - match.startedAt)),
        players: match.players,
        participants: {
          create: [...match.userIds].map(userId => ({
            userId,
            outcome:
              userId !== winner
                ? MatchOutcome.LOSS
                : autoWin
                  ? MatchOutcome.AUTO_WIN
                  : MatchOutcome.WIN,
          })),
        },
      },
    })
    .then(
      () => undefined,
      error =>
        log(LogLevel.ERROR, 'statistics:write-failed', {
          roomId: room.id,
          gameId,
          error: String(error),
        })
    );
  trackWrite(match.userIds, write);
}

export async function getStatistics(
  userId: string,
  { gameId, page, limit }: { gameId?: GameId; page: number; limit: number }
): Promise<StatisticsPage> {
  await pendingWrites.get(userId);
  const where = { userId, ...(gameId && { match: { gameId } }) };
  const [results, total] = await prisma.$transaction([
    prisma.multiplayerMatchResult.findMany({
      where,
      orderBy: [{ match: { finishedAt: 'desc' } }, { matchId: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
      include: { match: true },
    }),
    prisma.multiplayerMatchResult.count({ where }),
  ]);
  return {
    items: results.map(({ match, outcome }) => toMatchRecord(match, outcome)),
    total,
    page,
    limit,
  };
}

function toMatchRecord(
  match: {
    id: string;
    gameId: string;
    finishedAt: Date;
    durationMs: bigint;
    players: number;
  },
  outcome: MatchOutcome
): MatchRecord {
  return {
    id: match.id,
    gameId: match.gameId as GameId,
    winner: outcome !== MatchOutcome.LOSS,
    timestamp: match.finishedAt.getTime(),
    durationMs: Number(match.durationMs),
    players: match.players,
    ...(outcome === MatchOutcome.AUTO_WIN && { autoWin: true }),
  };
}

export async function clearStatistics(userId: string): Promise<void> {
  await pendingWrites.get(userId);
  await prisma.multiplayerMatchResult.deleteMany({ where: { userId } });
}
