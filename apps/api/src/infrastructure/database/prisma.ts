import { PrismaPg } from '@prisma/adapter-pg';

import { env } from '../../config/env.js';
import { PrismaClient } from '../../generated/prisma/client.js';
import { databaseUrlForPgAdapter } from './database-url.js';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  adapter: new PrismaPg(databaseUrlForPgAdapter(env.DATABASE_URL)),
});

if (env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
