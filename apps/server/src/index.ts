import http from 'node:http';

import express from 'express';
import { Server } from 'socket.io';

import config from './config/index.js';
import { LogLevel } from './constants/index.js';
import { closeAuth } from './features/auth/index.js';
import { registerRestHandlers } from './router/index.js';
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

registerRestHandlers(app, io);
registerSocketHandlers(io);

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
