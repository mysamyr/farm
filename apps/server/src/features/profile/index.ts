import { ERROR } from '@game/shared/constants';
import { AuthError, CsrfOriginRejectedError } from '@mysamyr/core';
import { getAuth, requireAuth } from '@mysamyr/express';
import express, { Router } from 'express';
import type { ErrorRequestHandler, RequestHandler } from 'express';

import config from '../../config/index.js';
import { LogLevel } from '../../constants/index.js';
import { log } from '../../services/logger.js';
import type { AppServer } from '../../types/index.js';
import { authenticateMiddleware } from '../auth/index.js';
import { renamePlayer } from '../player/player.service.js';

import { getProfile, updateUsername } from './profile.service.js';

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
