import { Router } from 'express';

import { authenticate } from '../../middleware/authentication.js';
import type { AuthenticationOptions } from '../../middleware/authentication.js';
import { asyncHandler, ApiError } from '../../shared/http.js';
import { updateProfileSchema } from './profile.schemas.js';
import { ProfileService } from './profile.service.js';

export interface ProfileRouterOptions extends AuthenticationOptions {
  service: ProfileService;
}

export function createProfileRouter(options: ProfileRouterOptions): Router {
  const router = Router();
  router.use(authenticate(options));

  router.get('/', asyncHandler(async (request, response) => {
    response.json(await options.service.get(request.auth!.id));
  }));
  router.patch('/', asyncHandler(async (request, response) => {
    const parsed = updateProfileSchema.safeParse(request.body);
    if (!parsed.success) throw new ApiError(422, 'VALIDATION_ERROR', 'Request body is invalid.', parsed.error.flatten());
    response.json(await options.service.update(request.auth!.id, parsed.data));
  }));
  return router;
}
