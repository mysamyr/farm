import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// The developer's own .env must not affect the results.
vi.mock('node:process', () => ({ loadEnvFile: vi.fn() }));

beforeEach(() => {
  vi.resetModules();
});
afterEach(() => {
  vi.unstubAllEnvs();
});

const loadConfig = async () => (await import('./index.js')).default;

it('falls back to local defaults outside production', async () => {
  vi.stubEnv('DATABASE_URL', '');
  vi.stubEnv('PORT', '');
  vi.stubEnv('APP_URL', 'https://games.test/play');

  expect(await loadConfig()).toMatchObject({
    PORT: 3000,
    APP_ORIGIN: 'https://games.test',
    DATABASE_URL: 'postgresql://farm:farm@localhost:5432/farm',
  });
});

it('refuses to start in production without a required value', async () => {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('APP_URL', '');

  await expect(loadConfig()).rejects.toThrow(
    'Missing required environment variable: APP_URL'
  );
});
