import path from 'node:path';

import express from 'express';
import type { ErrorRequestHandler, Express } from 'express';

import { LogLevel } from '../constants/index.js';
import { authRouter } from '../features/auth/index.js';
import { createProfileRouter } from '../features/profile/index.js';
import {
  getAvailableGames,
  requireEnabledGame,
} from '../games/availability.js';
import { gameRegistry } from '../games/index.js';
import { log } from '../services/logger.js';
import type { AppServer } from '../types/index.js';

const gameApiErrorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  log(LogLevel.ERROR, 'game:api:error', { error: String(error) });
  if (res.headersSent) {
    next(error);
    return;
  }
  const malformedJson = error instanceof SyntaxError && 'body' in error;
  const status =
    error instanceof Error &&
    'status' in error &&
    typeof error.status === 'number' &&
    error.status >= 400 &&
    error.status < 500
      ? error.status
      : 500;
  res.status(status).json({
    error: malformedJson ? 'Invalid JSON body' : 'Game API request failed',
  });
};

export function registerRestHandlers(app: Express, io: AppServer): void {
  app.use('/api/auth', authRouter);
  app.use('/api/profile', createProfileRouter(io));

  app.get('/api/games', async (_req, res) => {
    res.json(await getAvailableGames());
  });

  app.use('/api/games', express.json({ limit: '200kb' }));
  for (const { metadata, router } of gameRegistry.getCatalogEntries()) {
    if (router) {
      app.use(
        `/api/games/${metadata.id}`,
        requireEnabledGame(metadata.id),
        router
      );
    }
  }
  app.use('/api/games', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });
  app.use('/api/games', gameApiErrorHandler);

  const clientPath = path.join(process.cwd(), 'apps/client/dist');
  app.use(express.static(clientPath));
  app.get(/.*/, (_, res) => {
    res.sendFile(path.join(clientPath, 'index.html'));
  });
}
