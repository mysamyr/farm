import http from 'node:http';
import type { AddressInfo } from 'node:net';

import { ERROR } from '@game/shared/constants';
import type { RequestHandler } from 'express';
import express from 'express';
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';

import config from '../../config/index.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { AppServer } from '../../types/index.js';
import { renamePlayer } from '../player/player.service.js';

import { createProfileRouter } from './index.js';

const db = vi.hoisted(() => ({ findUnique: vi.fn(), update: vi.fn() }));
const session = vi.hoisted((): { userId: string | null } => ({
  userId: 'user',
}));

vi.mock('../../services/db.js', () => ({ prisma: { user: db } }));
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

const io = {} as AppServer;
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
  db.findUnique.mockReset();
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

it('returns the profile without caching it', async () => {
  db.findUnique.mockResolvedValue({ id: 'user', username: 'Anna' });

  const response = await fetch(url);

  expect(response.headers.get('Cache-Control')).toBe('no-store');
  expect(await response.json()).toEqual({ id: 'user', username: 'Anna' });
});

it('requires a session and an existing account', async () => {
  db.findUnique.mockResolvedValue(null);
  expect((await fetch(url)).status).toBe(404);

  session.userId = null;
  expect((await fetch(url)).status).toBe(401);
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
