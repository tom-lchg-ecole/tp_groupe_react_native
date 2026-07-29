import { Router } from 'express';

import { authenticate } from '../../middleware/authentication.js';
import type { AuthenticationOptions } from '../../middleware/authentication.js';
import { asyncHandler, ApiError } from '../../shared/http.js';
import { changePasswordSchema, loginSchema, refreshSchema, registerSchema } from './auth.schemas.js';
import { AuthService } from './auth.service.js';

export interface AuthRouterOptions extends AuthenticationOptions {
  service: AuthService;
}

const parseBody = <T>(schema: { safeParse(value: unknown): { success: true; data: T } | { success: false; error: { flatten(): unknown } } }, value: unknown): T => {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new ApiError(422, 'VALIDATION_ERROR', 'Request body is invalid.', parsed.error.flatten());
  return parsed.data;
};

export function createAuthRouter(options: AuthRouterOptions): Router {
  const router = Router();
  const authentication = authenticate(options);

  router.post('/register', asyncHandler(async (request, response) => {
    response.status(201).json(await options.service.register(parseBody(registerSchema, request.body)));
  }));
  router.post('/login', asyncHandler(async (request, response) => {
    response.json(await options.service.login(parseBody(loginSchema, request.body)));
  }));
  router.post('/refresh', asyncHandler(async (request, response) => {
    const { refreshToken } = parseBody(refreshSchema, request.body);
    response.json(await options.service.refresh(refreshToken));
  }));
  router.post('/logout', authentication, asyncHandler(async (request, response) => {
    await options.service.logout(request.auth!.sessionId);
    response.status(204).end();
  }));
  router.post('/change-password', authentication, asyncHandler(async (request, response) => {
    const input = parseBody(changePasswordSchema, request.body);
    await options.service.changePassword(request.auth!.id, input.currentPassword, input.newPassword);
    response.status(204).end();
  }));
  router.delete('/account', authentication, asyncHandler(async (request, response) => {
    await options.service.deleteAccount(request.auth!.id);
    response.status(204).end();
  }));

  return router;
}
