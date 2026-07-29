import { Router } from 'express';

export type HealthDependency = { name: 'database' | 'storage' | string; check: (signal: AbortSignal) => Promise<void> };
export type HealthOptions = { dependencies?: HealthDependency[]; timeoutMs?: number };

export function createHealthRouter({ dependencies = [], timeoutMs = 1_000 }: HealthOptions = {}): Router {
  const router = Router();
  router.get('/live', (_request, response) => response.status(200).json({ status: 'ok' }));
  router.get('/ready', async (_request, response) => {
    const checks = await Promise.all(dependencies.map((dependency) => runCheck(dependency, timeoutMs)));
    const unhealthy = checks.filter((check) => !check.ok).map((check) => check.name);
    return response.status(unhealthy.length === 0 ? 200 : 503).json({
      status: unhealthy.length === 0 ? 'ok' : 'unavailable',
      checks: checks.map(({ name, ok }) => ({ name, status: ok ? 'ok' : 'unavailable' })),
    });
  });
  return router;
}

async function runCheck(dependency: HealthDependency, timeoutMs: number): Promise<{ name: string; ok: boolean }> {
  const controller = new AbortController();
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      dependency.check(controller.signal),
      new Promise<never>((_resolve, reject) => {
        timeout = setTimeout(() => {
          controller.abort();
          reject(new Error('Health check timed out'));
        }, timeoutMs);
      }),
    ]);
    return { name: dependency.name, ok: true };
  } catch {
    return { name: dependency.name, ok: false };
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
