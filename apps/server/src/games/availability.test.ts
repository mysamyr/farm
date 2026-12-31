import http from 'node:http';
import type { AddressInfo } from 'node:net';

import { GameId } from '@game/shared/constants';
import express from 'express';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

import { prisma } from '../services/db.js';
import { setGameEnabled } from '../test/fake-db.js';

import { getAvailableGames, requireEnabledGame } from './availability.js';
import './index.js';

let server: http.Server;
let url: string;

beforeAll(async () => {
  server = http.createServer(
    express().use(
      '/farm',
      requireEnabledGame(GameId.farm),
      (_req, res) => void res.json({ ok: true })
    )
  );
  await new Promise<void>(resolve => {
    server.listen(0, '127.0.0.1', resolve);
  });
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/farm`;
});
afterAll(() => {
  server.close();
});

it('lists only registered games with an enabled row', async () => {
  vi.spyOn(prisma.game, 'findMany').mockResolvedValue([
    { id: 'chess' },
    { id: GameId.arena },
  ] as never);

  expect((await getAvailableGames()).map(({ id }) => id)).toEqual([
    GameId.arena,
  ]);
});

it('hides game routes while the game is disabled', async () => {
  expect((await fetch(url)).status).toBe(200);

  setGameEnabled(GameId.farm, false);

  const response = await fetch(url);
  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: 'API endpoint not found' });
});
