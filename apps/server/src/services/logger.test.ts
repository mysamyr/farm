import { EventEmitter } from 'node:events';

import type { Request, Response } from 'express';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// The developer's own .env must not affect the results.
vi.mock('node:process', () => ({ loadEnvFile: vi.fn() }));

beforeEach(() => {
  vi.resetModules();
});
afterEach(() => {
  vi.unstubAllEnvs();
});

it('logs from the configured level up', async () => {
  vi.stubEnv('LOG_LEVEL', 'warn');
  const { log } = await import('./logger.js');
  const { LogLevel } = await import('../constants/index.js');
  const output = vi.spyOn(console, 'log').mockImplementation(() => {});

  log(LogLevel.INFO, 'quiet');
  log(LogLevel.WARN, 'loud', { id: 1 });

  expect(output).toHaveBeenCalledOnce();
  expect(output.mock.calls[0]![0]).toMatch(/\[WARN\] loud \{"id":1\}$/);
});

it('keeps query strings out of the request log', async () => {
  vi.stubEnv('LOG_LEVEL', 'debug');
  const { loggingMiddleware } = await import('./logger.js');
  const output = vi.spyOn(console, 'log').mockImplementation(() => {});
  const res = Object.assign(new EventEmitter(), { statusCode: 200 });
  const next = vi.fn();

  loggingMiddleware(
    { method: 'GET', originalUrl: '/verify?token=secret' } as Request,
    res as unknown as Response,
    next
  );
  res.emit('finish');

  expect(next).toHaveBeenCalledOnce();
  expect(output.mock.calls[0]![0]).toContain('"url":"/verify"');
  expect(output.mock.calls[0]![0]).not.toContain('secret');
});
