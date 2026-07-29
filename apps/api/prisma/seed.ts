import { PrismaPg } from '@prisma/adapter-pg';

import { databaseUrlForPgAdapter } from '../src/infrastructure/database/database-url.js';
import { PrismaClient } from '../src/generated/prisma/client.js';

if (process.env.NODE_ENV === 'production') {
  throw new Error('Database seeding is disabled in production.');
}

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required to seed the database.');
}

const prisma = new PrismaClient({ adapter: new PrismaPg(databaseUrlForPgAdapter(databaseUrl)) });

try {
  await prisma.user.upsert({
    where: { email: 'demo@dressing.local' },
    update: { displayName: 'Demo Dressing' },
    create: {
      email: 'demo@dressing.local',
      passwordHash: 'seed-account-not-for-authentication',
      displayName: 'Demo Dressing',
    },
  });
} finally {
  await prisma.$disconnect();
}
