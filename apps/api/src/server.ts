import { createServer, type Server } from 'node:http';

import { createApp, type AppDependencies } from './app.js';
import { env } from './config/env.js';
import { prisma } from './infrastructure/database/prisma.js';

export type RunningServer = { server: Server; close: () => Promise<void> };
export type ServerDependencies = AppDependencies & { closeDependencies?: () => Promise<void> };

export function startServer(dependencies: ServerDependencies = {}): RunningServer {
  const server = createServer(createApp(dependencies));
  server.listen(env.PORT, () => console.log(`API listening on port ${env.PORT}`));

  let closing: Promise<void> | undefined;
  const close = () => closing ??= new Promise<void>((resolve, reject) => {
    server.close(async (error) => {
      if (error) return reject(error);
      try {
        await (dependencies.closeDependencies ?? (() => prisma.$disconnect()))();
        resolve();
      } catch (closeError) {
        reject(closeError);
      }
    });
  });
  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down`);
    void close().catch((error: unknown) => {
      console.error('Error while shutting down server', error);
      process.exitCode = 1;
    });
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  return { server, close };
}

startServer();
