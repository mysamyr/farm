import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      include: ['apps/*/src/**/*.{ts,tsx}', 'games/**/*.{ts,tsx}'],
      exclude: [
        '**/*.test.{ts,tsx}',
        '**/test/**',
        '**/generated/**',
        '**/dist/**',
      ],
    },
    projects: [
      {
        root,
        test: {
          name: 'server',
          environment: 'node',
          include: [
            'apps/server/src/**/*.test.ts',
            'games/*/server/**/*.test.ts',
            'games/*/shared/**/*.test.ts',
          ],
          restoreMocks: true,
          setupFiles: ['./apps/server/src/test/setup.ts'],
          // Set explicitly so a developer's .env never affects the tests.
          env: {
            NODE_ENV: 'test',
            LOG_LEVEL: 'error',
            APP_URL: 'http://localhost:5173',
            DATABASE_URL: 'postgresql://test:test@localhost:1/test',
          },
        },
      },
      {
        root,
        plugins: [react()],
        test: {
          name: 'client',
          environment: 'jsdom',
          include: [
            'apps/client/src/**/*.test.{ts,tsx}',
            'games/*/client/**/*.test.{ts,tsx}',
          ],
          setupFiles: ['./test/setup-client.ts'],
          restoreMocks: true,
        },
      },
    ],
  },
});
