import { PrismaPg } from '@prisma/adapter-pg';

import config from '../config/index.js';
import { PrismaClient } from '../generated/prisma/client.js';

export const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: config.DATABASE_URL,
    connectionTimeoutMillis: 5000,
  }),
});

/** The connection pool is lazy, so query once to fail at startup instead of on first use. */
export async function connectDatabase(): Promise<void> {
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (cause) {
    throw new Error(
      'Unable to connect to PostgreSQL. Check DATABASE_URL and ensure the database is running.',
      { cause }
    );
  }
}
