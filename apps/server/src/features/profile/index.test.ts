import http from 'node:http';
import type { AddressInfo } from 'node:net';

import { ERROR, GameId } from '@game/shared/constants';
import type { RequestHandler } from 'express';
import express from 'express';
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';

import config from '../../config/index.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { AppServer } from '../../types/index.js';
import { renamePlayer } from '../player/player.service.js';

import { createProfileRouter } from './index.js';

const db = vi.hoisted(() => ({
  findUnique: vi.fn(),
  update: vi.fn(),
  updateMany: vi.fn(),
}));
const favorites = vi.hoisted(() => ({
  findMany: vi.fn(),
  upsert: vi.fn(),
  deleteMany: vi.fn(),
}));
const games = vi.hoisted(() => ({ findUnique: vi.fn() }));
const results = vi.hoisted(() => ({
  findMany: vi.fn(),
  count: vi.fn(),
  deleteMany: vi.fn(),
}));
const session = vi.hoisted((): { userId: string | null } => ({
  userId: 'user',
}));

vi.mock('../../services/db.js', () => ({
  prisma: {
    user: db,
    userGameFavorite: favorites,
    game: games,
    multiplayerMatchResult: results,
    $transaction: (operations: Promise<unknown>[]) => Promise.all(operations),
  },
}));
vi.mock('../../games/registry.js', () => ({
  gameRegistry: {
    getRegisteredGames: () => [GameId.farm, GameId.arena],
    getCatalogEntries: () =>
      Object.values(GameId).map(id => ({ metadata: { id } })),
  },
}));
vi.mock('../auth/index.js', () => ({
  authenticateMiddleware: ((_req, _res, next) =>
    next()) satisfies RequestHandler,
}));
vi.mock('../player/player.service.js', () => ({ renamePlayer: vi.fn() }));
vi.mock('@mysamyr/express', async () => {
  const { NotAuthenticatedError } =
    await vi.importActual<typeof import('@mysamyr/core')>('@mysamyr/core');
  return {
    getAuth: () => ({ userId: session.userId }),
    requireAuth: ((_req, _res, next) =>
      next(
        session.userId ? undefined : new NotAuthenticatedError()
      )) satisfies RequestHandler,
  };
});

const io = { sockets: { sockets: new Map() } } as AppServer;
let server: http.Server;
let url: string;

beforeAll(async () => {
  server = http.createServer(
    express().use('/profile', createProfileRouter(io))
  );
  await new Promise<void>(resolve => {
    server.listen(0, '127.0.0.1', resolve);
  });
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/profile`;
});
afterAll(() => {
  server.close();
});

beforeEach(() => {
  session.userId = 'user';
  favorites.findMany.mockReset().mockResolvedValue([]);
  favorites.upsert.mockReset().mockResolvedValue({});
  favorites.deleteMany.mockReset().mockResolvedValue({ count: 0 });
  games.findUnique.mockReset().mockResolvedValue({ enabled: true });
  db.findUnique.mockReset();
  db.updateMany.mockReset().mockResolvedValue({ count: 1 });
  results.findMany.mockReset();
  results.count.mockReset();
  results.deleteMany.mockReset();
  db.update
    .mockReset()
    .mockImplementation(({ data }: { data: { username: string } }) =>
      Promise.resolve({ id: 'user', username: data.username })
    );
  vi.mocked(renamePlayer).mockReset();
});

async function rename(
  body: string,
  origin: string = config.APP_ORIGIN
): Promise<{ status: number; body: unknown }> {
  const response = await fetch(`${url}/username`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body,
  });
  return { status: response.status, body: await response.json() };
}

const withName = (username: unknown) => JSON.stringify({ username });

const favoriteRequest = (
  method: string,
  gameId = GameId.shikaku,
  Origin = config.APP_ORIGIN
) => fetch(`${url}/favorites/${gameId}`, { method, headers: { Origin } });

it('lists only available catalog favorites for the signed-in account without caching', async () => {
  favorites.findMany.mockResolvedValue([{ gameId: GameId.shikaku }]);
  const response = await fetch(`${url}/favorites`);
  expect(response.headers.get('Cache-Control')).toBe('no-store');
  expect(await response.json()).toEqual({ gameIds: [GameId.shikaku] });
  expect(favorites.findMany).toHaveBeenCalledWith({
    where: {
      userId: 'user',
      game: { enabled: true },
      gameId: { in: Object.values(GameId) },
    },
    select: { gameId: true },
  });
});

it('adds single-player favorites idempotently and scopes them to the session', async () => {
  session.userId = 'another-user';
  expect((await favoriteRequest('PUT')).status).toBe(204);
  expect((await favoriteRequest('PUT')).status).toBe(204);
  expect(favorites.upsert).toHaveBeenCalledTimes(2);
  expect(favorites.upsert).toHaveBeenCalledWith({
    where: {
      userId_gameId: { userId: 'another-user', gameId: GameId.shikaku },
    },
    create: { userId: 'another-user', gameId: GameId.shikaku },
    update: {},
  });
});

it('rejects unknown or disabled additions but allows repeated removal of disabled favorites', async () => {
  expect(
    (
      await fetch(`${url}/favorites/unknown`, {
        method: 'PUT',
        headers: { Origin: config.APP_ORIGIN },
      })
    ).status
  ).toBe(404);
  games.findUnique.mockResolvedValue({ enabled: false });
  expect((await favoriteRequest('PUT')).status).toBe(404);
  expect(favorites.upsert).not.toHaveBeenCalled();
  expect((await favoriteRequest('DELETE')).status).toBe(204);
  expect((await favoriteRequest('DELETE')).status).toBe(204);
  expect(favorites.deleteMany).toHaveBeenCalledWith({
    where: { userId: 'user', gameId: GameId.shikaku },
  });
});

it('requires authentication and the app origin for favorites writes', async () => {
  for (const method of ['PUT', 'DELETE']) {
    expect(
      (await favoriteRequest(method, GameId.shikaku, 'https://evil.test'))
        .status
    ).toBe(403);
    expect((await fetch(`${url}/favorites/shikaku`, { method })).status).toBe(
      403
    );
  }
  session.userId = null;
  expect((await fetch(`${url}/favorites`)).status).toBe(401);
  for (const method of ['PUT', 'DELETE']) {
    expect((await favoriteRequest(method)).status).toBe(401);
  }
  expect(favorites.upsert).not.toHaveBeenCalled();
  expect(favorites.deleteMany).not.toHaveBeenCalled();
});

it('handles a removed game during addition and hides unexpected database failures', async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  favorites.upsert.mockRejectedValue(
    new Prisma.PrismaClientKnownRequestError('deleted', {
      code: 'P2003',
      clientVersion: '7',
    })
  );
  games.findUnique
    .mockResolvedValueOnce({ enabled: true })
    .mockResolvedValueOnce(null);
  expect((await favoriteRequest('PUT')).status).toBe(404);
  favorites.upsert.mockRejectedValue(new Error('db password'));
  const response = await favoriteRequest('PUT');
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({ error: 'Profile request failed' });
});

it('returns the profile without caching it', async () => {
  const profile = {
    id: 'user',
    username: 'Anna',
    language: 'ua',
    theme: 'dark',
  };
  db.findUnique.mockResolvedValue(profile);

  const response = await fetch(url);

  expect(response.headers.get('Cache-Control')).toBe('no-store');
  expect(await response.json()).toEqual(profile);
});

const patchPreferences = (body: unknown, Origin = config.APP_ORIGIN) =>
  fetch(`${url}/preferences`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Origin },
    body: JSON.stringify(body),
  });

it.each([
  { language: 'ua' },
  { theme: 'dark' },
  { language: 'en', theme: 'light' },
])('updates only the supplied preferences: %j', async preferences => {
  expect((await patchPreferences(preferences)).status).toBe(204);
  expect(db.updateMany).toHaveBeenCalledWith({
    where: { id: 'user' },
    data: preferences,
  });
});

it.each([
  {},
  { language: 'uk' },
  { theme: null },
  { theme: 'dark', id: 'other' },
])('rejects invalid preferences without updating anything: %j', async body => {
  expect((await patchPreferences(body)).status).toBe(400);
  expect(db.updateMany).not.toHaveBeenCalled();
});

it('only accepts preference changes from the authenticated app', async () => {
  expect(
    (await patchPreferences({ theme: 'dark' }, 'https://other.test')).status
  ).toBe(403);
  session.userId = null;
  expect((await patchPreferences({ theme: 'dark' })).status).toBe(401);
  expect(db.updateMany).not.toHaveBeenCalled();
});

it('requires a session and an existing account', async () => {
  db.findUnique.mockResolvedValue(null);
  expect((await fetch(url)).status).toBe(404);

  session.userId = null;
  expect((await fetch(url)).status).toBe(401);
});

it('returns a page of the signed-in account’s results, newest first', async () => {
  results.findMany.mockResolvedValue([
    {
      match: {
        id: 'new',
        gameId: 'farm',
        finishedAt: new Date(3_000),
        durationMs: 200n,
        players: 2,
      },
      outcome: 'AUTO_WIN',
    },
    {
      match: {
        id: 'old',
        gameId: 'farm',
        finishedAt: new Date(2_000),
        durationMs: 100n,
        players: 3,
      },
      outcome: 'LOSS',
    },
  ]);
  results.count.mockResolvedValue(7);
  const response = await fetch(`${url}/statistics?gameId=farm&page=2&limit=2`);

  expect(response.headers.get('Cache-Control')).toBe('no-store');
  expect(await response.json()).toEqual({
    items: [
      {
        id: 'new',
        gameId: 'farm',
        timestamp: 3_000,
        durationMs: 200,
        players: 2,
        winner: true,
        autoWin: true,
      },
      {
        id: 'old',
        gameId: 'farm',
        timestamp: 2_000,
        durationMs: 100,
        players: 3,
        winner: false,
      },
    ],
    total: 7,
    page: 2,
    limit: 2,
  });
  const where = { userId: 'user', match: { gameId: 'farm' } };
  expect(results.findMany).toHaveBeenCalledExactlyOnceWith({
    where,
    orderBy: [{ match: { finishedAt: 'desc' } }, { matchId: 'desc' }],
    skip: 2,
    take: 2,
    include: { match: true },
  });
  expect(results.count).toHaveBeenCalledExactlyOnceWith({ where });
});

it('returns results across all games by default', async () => {
  results.findMany.mockResolvedValue([]);
  results.count.mockResolvedValue(0);

  expect(await (await fetch(`${url}/statistics`)).json()).toEqual({
    items: [],
    total: 0,
    page: 1,
    limit: 10,
  });
  expect(results.count).toHaveBeenCalledExactlyOnceWith({
    where: { userId: 'user' },
  });
});

it('rejects invalid and unauthenticated history requests', async () => {
  for (const query of [
    'gameId=shikaku',
    'page=0',
    'page=1.5',
    'limit=51',
    'limit=abc',
  ]) {
    expect((await fetch(`${url}/statistics?${query}`)).status).toBe(400);
  }
  session.userId = null;
  expect((await fetch(`${url}/statistics`)).status).toBe(401);
  expect(results.findMany).not.toHaveBeenCalled();
});

it('only clears the signed-in account’s results and requires the app origin', async () => {
  const clear = (Origin: string) =>
    fetch(`${url}/statistics`, { method: 'DELETE', headers: { Origin } });
  expect((await clear('https://evil.test')).status).toBe(403);
  expect((await clear(config.APP_ORIGIN)).status).toBe(204);
  expect(results.deleteMany).toHaveBeenCalledExactlyOnceWith({
    where: { userId: 'user' },
  });
});

it('saves a trimmed name and updates open rooms', async () => {
  expect(await rename(withName('  Anna '))).toEqual({
    status: 200,
    body: { id: 'user', username: 'Anna' },
  });
  expect(renamePlayer).toHaveBeenCalledWith(io, 'user', 'Anna');
});

it('stores equal-looking names in one form', async () => {
  await rename(withName('Zoe\u0301'));

  expect(db.update).toHaveBeenCalledWith(
    expect.objectContaining({ data: { username: 'Zo\u00e9' } })
  );
});

it.each([undefined, 42, 'x', ' x ', 'x'.repeat(17)])(
  'rejects %j as a name',
  async name => {
    expect(await rename(withName(name))).toEqual({
      status: 400,
      body: { error: ERROR.INVALID_PLAYER_NAME_LENGTH },
    });
    expect(db.update).not.toHaveBeenCalled();
  }
);

it('reports a taken name', async () => {
  db.update.mockRejectedValue(
    new Prisma.PrismaClientKnownRequestError('taken', {
      code: 'P2002',
      clientVersion: '7',
    })
  );

  expect(await rename(withName('Anna'))).toEqual({
    status: 409,
    body: { error: ERROR.USERNAME_TAKEN },
  });
  expect(renamePlayer).not.toHaveBeenCalled();
});

it('rejects requests from other sites', async () => {
  const { status } = await rename(withName('Anna'), 'https://evil.test');

  expect(status).toBe(403);
  expect(db.update).not.toHaveBeenCalled();
});

it('explains malformed JSON and hides unexpected failures', async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  db.update.mockRejectedValue(new Error('db password'));

  expect(await rename('{')).toEqual({
    status: 400,
    body: { error: 'Invalid JSON body' },
  });
  expect(await rename(withName('Anna'))).toEqual({
    status: 500,
    body: { error: 'Profile request failed' },
  });
});
