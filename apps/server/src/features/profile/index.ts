import { ERROR } from '@game/shared/constants';
import { AuthError, CsrfOriginRejectedError } from '@mysamyr/core';
import { getAuth, requireAuth } from '@mysamyr/express';
import express, { Router } from 'express';
import type { ErrorRequestHandler, RequestHandler } from 'express';

import config from '../../config/index.js';
import { LogLevel } from '../../constants/index.js';
import { gameRegistry } from '../../games/registry.js';
import { log } from '../../services/logger.js';
import type { AppServer } from '../../types/index.js';
import { authenticateMiddleware } from '../auth/index.js';
import { renamePlayer } from '../player/player.service.js';
import {
  clearStatistics,
  getStatistics,
} from '../statistics/statistics.service.js';

import {
  addFavoriteGame,
  getFavoriteGames,
  removeFavoriteGame,
} from './favorites.service.js';
import {
  getProfile,
  parsePreferences,
  updatePreferences,
  updateUsername,
} from './profile.service.js';

const MAX_STATISTICS_LIMIT = 50;

const requireAppOrigin: RequestHandler = (req, _res, next) => {
  next(
    req.get('Origin') === config.APP_ORIGIN
      ? undefined
      : new CsrfOriginRejectedError()
  );
};

const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error instanceof AuthError && error.statusCode < 500) {
    res.status(error.statusCode).json({ error: error.code });
    return;
  }
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ error: 'Invalid JSON body' });
    return;
  }
  log(LogLevel.ERROR, 'profile:api:error', { error: String(error) });
  res.status(500).json({ error: 'Profile request failed' });
};

export function createProfileRouter(io: AppServer): Router {
  const router = Router();
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  router.use(authenticateMiddleware, requireAuth);

  router.get('/', async (req, res) => {
    const profile = await getProfile(getAuth(req).userId);
    if (!profile) {
      res.status(404).json({ error: ERROR.PLAYER_NOT_FOUND });
      return;
    }
    res.json(profile);
  });

  router.patch(
    '/preferences',
    requireAppOrigin,
    express.json(),
    async (req, res) => {
      const preferences = parsePreferences(req.body);
      if (!preferences) {
        res.status(400).json({ error: 'Invalid preferences' });
        return;
      }
      if (!(await updatePreferences(getAuth(req).userId, preferences))) {
        res.status(404).json({ error: ERROR.PLAYER_NOT_FOUND });
        return;
      }
      res.sendStatus(204);
    }
  );

  router.get('/favorites', async (req, res) => {
    res.json(await getFavoriteGames(getAuth(req).userId));
  });

  router.put('/favorites/:gameId', requireAppOrigin, async (req, res) => {
    const gameId = gameRegistry
      .getCatalogEntries()
      .find(({ metadata }) => metadata.id === req.params.gameId)?.metadata.id;
    if (!gameId || !(await addFavoriteGame(getAuth(req).userId, gameId))) {
      res.status(404).json({ error: 'Game not found' });
      return;
    }
    res.sendStatus(204);
  });

  router.delete('/favorites/:gameId', requireAppOrigin, async (req, res) => {
    const gameId = gameRegistry
      .getCatalogEntries()
      .find(({ metadata }) => metadata.id === req.params.gameId)?.metadata.id;
    if (!gameId) {
      res.status(404).json({ error: 'Game not found' });
      return;
    }
    await removeFavoriteGame(getAuth(req).userId, gameId);
    res.sendStatus(204);
  });

  router.get('/statistics', async (req, res) => {
    const { gameId: rawGameId, page = '1', limit = '10' } = req.query;
    const gameId = gameRegistry
      .getRegisteredGames()
      .find(id => String(id) === rawGameId);
    const pageNumber = Number(page);
    const limitNumber = Number(limit);
    if (
      (rawGameId !== undefined && !gameId) ||
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      !Number.isInteger(limitNumber) ||
      limitNumber < 1 ||
      limitNumber > MAX_STATISTICS_LIMIT
    ) {
      res.status(400).json({ error: 'Invalid statistics query' });
      return;
    }
    res.json(
      await getStatistics(getAuth(req).userId, {
        gameId,
        page: pageNumber,
        limit: limitNumber,
      })
    );
  });

  router.delete('/statistics', requireAppOrigin, async (req, res) => {
    await clearStatistics(getAuth(req).userId);
    res.sendStatus(204);
  });

  router.put(
    '/username',
    requireAppOrigin,
    express.json(),
    async (req, res) => {
      const { userId } = getAuth(req);
      const body = req.body as { username?: unknown } | undefined;
      const result = await updateUsername(userId, body?.username);
      if (!result.ok) {
        res
          .status(result.error === ERROR.USERNAME_TAKEN ? 409 : 400)
          .json({ error: result.error });
        return;
      }

      const { profile } = result;
      if (profile.username) renamePlayer(io, userId, profile.username);
      log(LogLevel.INFO, 'profile:renamed', { userId });
      res.json(profile);
    }
  );

  router.use(errorHandler);
  return router;
}
