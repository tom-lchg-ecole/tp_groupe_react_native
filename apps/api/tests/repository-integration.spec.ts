import { test } from 'vitest';

/**
 * Opt-in smoke-test boundary: CI must supply a non-production Supabase URL.
 * It deliberately does not create a local database or run migrations itself.
 */
test.skipIf(!isSafeTestDatabase())('Supabase repository integration is only enabled for an explicit non-production DATABASE_URL', async () => {
  // Migration/repository smoke tests belong here once the final Prisma schema exposes all repositories.
});

function isSafeTestDatabase(): boolean {
  const url = process.env.DATABASE_URL;
  return process.env.NODE_ENV === 'test' && Boolean(url) && !/production|prod/i.test(url!);
}
