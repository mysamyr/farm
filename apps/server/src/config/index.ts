import path from 'node:path';
import { loadEnvFile } from 'node:process';

import { Env, LogLevel } from '../constants/index.js';

try {
  // The working directory differs between scripts, so resolve the root .env by path.
  loadEnvFile(path.join(import.meta.dirname, '../../../../.env'));
} catch (e: unknown) {
  if ((e as NodeJS.ErrnoException).code === 'ENOENT') {
    console.warn('No .env file found or could not be loaded.');
  }
}

const ENV = (process.env.NODE_ENV as Env) || Env.DEVELOPMENT;

/** Development falls back to docker-compose.yaml defaults; production must be explicit. */
function required(name: string, developmentDefault: string): string {
  const value = process.env[name];
  if (value) return value;
  if (ENV === Env.PRODUCTION) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return developmentDefault;
}

const APP_URL = required('APP_URL', 'http://localhost:5173');

export default {
  ENV,
  PORT: Number(process.env.PORT) || 3000,
  LOG_LEVEL: (process.env.LOG_LEVEL as LogLevel) || LogLevel.INFO,
  APP_URL,
  APP_ORIGIN: new URL(APP_URL).origin,
  TRUST_PROXY: Number(process.env.TRUST_PROXY) || 0,
  DATABASE_URL: required(
    'DATABASE_URL',
    'postgresql://farm:farm@localhost:5432/farm'
  ),
  AUTH_SECRET: required(
    'AUTH_SECRET',
    'development-only-secret-do-not-use-in-production'
  ),
  SMTP_HOST: required('SMTP_HOST', 'localhost'),
  SMTP_PORT: Number(process.env.SMTP_PORT) || 1025,
  SMTP_USER: process.env.SMTP_USER ?? '',
  SMTP_PASS: process.env.SMTP_PASS ?? '',
  EMAIL_FROM: required('EMAIL_FROM', 'Game Hub <noreply@game-hub.test>'),
  SUPPORT_CONTACT: required('SUPPORT_CONTACT', 'support@game-hub.test'),
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID ?? '',
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET ?? '',
} satisfies {
  ENV: Env;
  PORT: number;
  LOG_LEVEL: LogLevel;
  [key: string]: string | number;
};
