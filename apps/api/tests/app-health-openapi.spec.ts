import request from 'supertest';
import { describe, expect, test } from 'vitest';

import { createTestApp } from './support/app-factory.js';

describe('HTTP composition', () => {
  test('keeps liveness local and reports failed readiness dependencies without leaking errors', async () => {
    await request(createTestApp())
      .get('/health/live')
      .expect(200)
      .expect({ status: 'ok' });

    const ready = await request(createTestApp({
      health: { dependencies: [{ name: 'database', check: async () => { throw new Error('secret connection detail'); } }] },
    }))
      .get('/health/ready')
      .expect(503);
    expect(ready.body).toEqual({ status: 'unavailable', checks: [{ name: 'database', status: 'unavailable' }] });
  });

  test('exposes OpenAPI, documentation, and the structured 404 envelope', async () => {
    const app = createTestApp();
    const specification = await request(app).get('/openapi.json').expect(200);
    expect(specification.body.openapi).toBe('3.0.3');
    await request(app).get('/docs').redirects(1).expect(200).expect('content-type', /html/);
    const unknown = await request(app).get('/not-found').expect(404);
    expect(unknown.body.error).toMatchObject({ code: 'NOT_FOUND' });
    expect(unknown.body.error.requestId).toEqual(expect.any(String));
  });

  test('enforces CORS allow-list, JSON validation, auth protection, and authentication rate limiting', async () => {
    const app = createTestApp();
    await request(app)
      .get('/health/live')
      .set('Origin', 'https://mobile.example.test')
      .expect('access-control-allow-origin', 'https://mobile.example.test')
      .expect(200);
    await request(app).get('/api/v1/garments').expect(401);
    await request(app).post('/api/v1/auth/register').send({ email: 'not-an-email' }).expect(422);
    const rateLimitedApp = createTestApp({ authRateLimit: { max: 1, windowMs: 60_000 } });
    await request(rateLimitedApp).post('/api/v1/auth/login').send({ email: 'not-an-email' }).expect(422);
    await request(rateLimitedApp).post('/api/v1/auth/login').send({ email: 'not-an-email' }).expect(429);
  });
});
