import http from 'node:http';
import path from 'node:path';

import express from 'express';
import type { ErrorRequestHandler } from 'express';
import { Server } from 'socket.io';

import config from './config/index.js';
import { LogLevel } from './constants/index.js';
import { gameRegistry } from './games/index.js';
import { loggingMiddleware, log } from './services/logger.js';
import { registerSocketHandlers } from './socket/handlers.js';

import type { AppServer } from './types/index.js';

const app = express();
const server = http.createServer(app);
const io: AppServer = new Server(server, {
  cors: { origin: '*' },
  pingTimeout: 60 * 1000,
  connectionStateRecovery: {
    maxDisconnectionDuration: 60 * 1000,
  },
  perMessageDeflate: false,
  maxHttpBufferSize: 200 * 1024,
});

app.use(loggingMiddleware);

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

server.listen(config.PORT, (): void => {
  log(LogLevel.INFO, `Server started on port ${config.PORT}`);
});
