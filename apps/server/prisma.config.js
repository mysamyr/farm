import path from 'node:path';
import { loadEnvFile } from 'node:process';

import { defineConfig } from 'prisma/config';

try {
  loadEnvFile(path.join(import.meta.dirname, '../../.env'));
} catch (e) {
  if (e.code !== 'ENOENT') throw e;
}

export default defineConfig({
  schema: path.join(import.meta.dirname, 'prisma', 'schema.prisma'),
  datasource: {
    // Matches the development default in src/config; empty is fine for `generate`.
    url:
      process.env.DATABASE_URL ??
      (process.env.NODE_ENV === 'production'
        ? ''
        : 'postgresql://farm:farm@localhost:5432/farm'),
  },
});
