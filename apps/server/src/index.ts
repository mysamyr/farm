import http from 'node:http';
import path from 'node:path';

import express from 'express';
import type { ErrorRequestHandler } from 'express';
import { Server } from 'socket.io';

import config from './config/index.js';
import { LogLevel } from './constants/index.js';
import { authRouter, closeAuth } from './features/auth/index.js';
import { createProfileRouter } from './features/profile/index.js';
import { gameRegistry } from './games/index.js';
import { connectDatabase } from './services/db.js';
import { loggingMiddleware, log } from './services/logger.js';
import { registerSocketHandlers } from './socket/handlers.js';

import type { AppServer } from './types/index.js';

const app = express();
const server = http.createServer(app);
const io: AppServer = new Server(server, {
  cors: { origin: config.APP_ORIGIN, credentials: true },
  pingTimeout: 60 * 1000,
  connectionStateRecovery: {
    maxDisconnectionDuration: 60 * 1000,
    skipMiddlewares: false,
  },
  perMessageDeflate: false,
  maxHttpBufferSize: 200 * 1024,
});

app.set('trust proxy', config.TRUST_PROXY);
app.use(loggingMiddleware);

app.use('/api/auth', authRouter);
app.use('/api/profile', createProfileRouter(io));

// API endpoint to get available games
app.get('/api/games', (_req, res) => {
  res.json(gameRegistry.getAllMetadata());
});

app.use('/api/games', express.json({ limit: '200kb' }));
for (const { metadata, router } of gameRegistry.getCatalogEntries()) {
  if (router) {
    app.use(`/api/games/${metadata.id}`, router);
  }
}
app.use('/api/games', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});
const gameApiErrorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  log(LogLevel.ERROR, 'game:api:error', { error: String(error) });
  if (res.headersSent) {
    _next(error);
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
app.use('/api/games', gameApiErrorHandler);

registerSocketHandlers(io);

const clientPath = path.join(process.cwd(), 'apps/client/dist');
app.use(express.static(clientPath));

app.get(/.*/, (_, res) => {
  res.sendFile(path.join(clientPath, 'index.html'));
});

await connectDatabase();

server.listen(config.PORT, (): void => {
  log(LogLevel.INFO, `Server started on port ${config.PORT}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    log(LogLevel.INFO, 'Server stopping', { signal });
    void io
      .close()
      .then(closeAuth)
      .catch((error: unknown) => {
        log(LogLevel.ERROR, 'Server shutdown failed', { error: String(error) });
      })
      .finally(() => process.exit());
  });
}
