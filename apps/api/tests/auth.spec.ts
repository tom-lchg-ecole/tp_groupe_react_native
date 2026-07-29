import { expect, test } from 'vitest';

import { AuthService } from '../src/modules/auth/auth.service.js';
import { loginSchema, registerSchema } from '../src/modules/auth/auth.schemas.js';
import { FakeAuthRepository } from './support/fakes.js';

const options = { accessTokenSecret: 'a'.repeat(32), refreshTokenSecret: 'b'.repeat(32), accessTokenTtlSeconds: 60, refreshTokenTtlSeconds: 600 };

test('auth registers, rotates refresh sessions, and revokes a reused refresh token', async () => {
  const repository = new FakeAuthRepository();
  const service = new AuthService(repository, options);
  const session = await service.register({ email: 'me@example.test', password: 'correct horse battery staple', displayName: 'Me' });
  const rotated = await service.refresh(session.refreshToken);
  expect(rotated.refreshToken).not.toBe(session.refreshToken);
  await expect(service.refresh(session.refreshToken)).rejects.toMatchObject({ code: 'INVALID_REFRESH_TOKEN' });
  await expect(service.refresh(rotated.refreshToken)).rejects.toMatchObject({ code: 'INVALID_REFRESH_TOKEN' });
});

test('auth rejects duplicate registration and invalid credentials', async () => {
  const service = new AuthService(new FakeAuthRepository(), options);
  await service.register({ email: 'me@example.test', password: 'correct horse battery staple', displayName: 'Me' });
  await expect(service.register({ email: 'me@example.test', password: 'correct horse battery staple', displayName: 'Me' })).rejects.toMatchObject({ code: 'EMAIL_ALREADY_IN_USE' });
  await expect(service.login({ email: 'me@example.test', password: 'wrong password long enough' })).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
});

test('auth Zod inputs reject malformed emails and short passwords before persistence', () => {
  expect(registerSchema.safeParse({ email: 'not-an-email', password: 'short', displayName: '' }).success).toBe(false);
  expect(loginSchema.safeParse({ email: 'not-an-email', password: '' }).success).toBe(false);
});
