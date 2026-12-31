import { AuthCore, SessionExpiredError } from '@mysamyr/core';
import { PrismaAdapter } from '@mysamyr/db-prisma';
import { NodemailerAdapter } from '@mysamyr/email-nodemailer';

import config from '../../config/index.js';
import { LogLevel } from '../../constants/index.js';
import { prisma } from '../../services/db.js';
import { log } from '../../services/logger.js';

export const COOKIE_OPTIONS = { prefix: 'farm' };
const SESSION_COOKIE = `${COOKIE_OPTIONS.prefix}_session`;

const emailAdapter = new NodemailerAdapter({
  host: config.SMTP_HOST,
  port: config.SMTP_PORT,
  auth: { user: config.SMTP_USER, pass: config.SMTP_PASS },
});

export const auth = new AuthCore({
  db: new PrismaAdapter(prisma),
  email: emailAdapter,
  appName: 'Game Hub',
  senderAddress: config.EMAIL_FROM,
  supportContact: config.SUPPORT_CONTACT,
  secret: config.AUTH_SECRET,
  google:
    config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET
      ? {
          clientId: config.GOOGLE_CLIENT_ID,
          clientSecret: config.GOOGLE_CLIENT_SECRET,
          redirectUri: `${config.APP_ORIGIN}/api/auth/oauth/google/callback`,
        }
      : undefined,
  logger: {
    debug: (message, meta) => log(LogLevel.DEBUG, `auth: ${message}`, meta),
    info: (message, meta) => log(LogLevel.INFO, `auth: ${message}`, meta),
    warn: (message, meta) => log(LogLevel.WARN, `auth: ${message}`, meta),
    error: (message, meta) => log(LogLevel.ERROR, `auth: ${message}`, meta),
  },
});

function readSessionToken(cookieHeader: string | undefined): string | null {
  for (const pair of cookieHeader?.split(';') ?? []) {
    const [name, value] = pair.trim().split('=');
    if (name === SESSION_COOKIE && value) return value;
  }
  return null;
}

/** Resolve a raw Cookie header to a user id; storage failures propagate. */
export async function getSessionUserId(
  cookieHeader: string | undefined
): Promise<string | null> {
  const token = readSessionToken(cookieHeader);
  if (!token) return null;
  try {
    const session = await auth.session.validate(token);
    return session.userId;
  } catch (error) {
    if (error instanceof SessionExpiredError) return null;
    throw error;
  }
}

/** Stop email delivery, then release SMTP and database connections. */
export async function closeAuth(): Promise<void> {
  await auth.close();
  emailAdapter.close();
  await prisma.$disconnect();
}
