import { createApp, type AppDependencies } from '../../src/app.js';
import { signToken } from '../../src/shared/tokens.js';
import { ids } from './fakes.js';

/** Test-only composition root: callers inject routes/services and never instantiate Prisma. */
export const createTestApp = (overrides: AppDependencies = {}) => createApp({
  env: { CORS_ORIGINS: ['https://mobile.example.test'], NODE_ENV: 'test' },
  authRateLimit: { max: 2, windowMs: 60_000 },
  ...overrides,
});

export const bearerFor = (userId = ids.user, secret = 'a'.repeat(32)) => ({
  authorization: `Bearer ${signToken({ subject: userId, sessionId: '55555555-5555-4555-8555-555555555555', type: 'access', secret, ttlSeconds: 60 })}`,
});
