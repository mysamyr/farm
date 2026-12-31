import { authenticate, createAuthRouter } from '@mysamyr/express';

import config from '../../config/index.js';

import { auth, COOKIE_OPTIONS } from './auth.service.js';

export const authRouter = createAuthRouter(auth, {
  appUrl: config.APP_URL,
  cookies: COOKIE_OPTIONS,
});

export const authenticateMiddleware = authenticate(auth, {
  cookies: COOKIE_OPTIONS,
});

export { closeAuth, getSessionUserId } from './auth.service.js';
