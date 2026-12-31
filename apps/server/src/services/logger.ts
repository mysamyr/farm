import type { NextFunction, Request, Response } from 'express';

import config from '../config/index.js';
import { LogLevel } from '../constants/index.js';

const levels: Record<LogLevel, number> = {
  [LogLevel.DEBUG]: 10,
  [LogLevel.INFO]: 20,
  [LogLevel.WARN]: 30,
  [LogLevel.ERROR]: 40,
};

export function log(
  level: LogLevel,
  msg: string,
  meta?: Record<string, unknown>
) {
  if (levels[level] < levels[config.LOG_LEVEL]) return;
  const time = new Date().toISOString();
  const payload = meta ? ` ${JSON.stringify(meta)}` : '';

  console.log(`[${time}] [${level.toUpperCase()}] ${msg}${payload}`);
}

export function loggingMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    log(LogLevel.DEBUG, 'http', {
      method: req.method,
      // Query strings may carry one-time tokens.
      url: req.originalUrl.split('?', 1)[0],
      status: res.statusCode,
      ms,
    });
  });
  next();
}
