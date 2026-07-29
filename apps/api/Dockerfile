FROM node:22-alpine AS base
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY packages/contracts/package.json ./packages/contracts/package.json
RUN npm ci \
  --workspace @projet-dressing/api \
  --workspace @projet-dressing/contracts \
  --include-workspace-root=false

COPY tsconfig.base.json ./
COPY packages/contracts/tsconfig.json ./packages/contracts/tsconfig.json
COPY packages/contracts/src ./packages/contracts/src
COPY apps/api/tsconfig.json ./apps/api/tsconfig.json
COPY apps/api ./apps/api

RUN npm run build --workspace @projet-dressing/contracts

WORKDIR /app/apps/api
RUN DATABASE_URL='postgresql://prisma:prisma@localhost:5432/prisma?schema=public' npm run prisma:generate && npm run build
ENV NODE_ENV=production
EXPOSE 3000
CMD ["sh", "-c", "npm run prisma:migrate:deploy && node dist/server.js"]
