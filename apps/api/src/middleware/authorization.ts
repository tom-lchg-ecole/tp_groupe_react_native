import type { RequestHandler } from 'express';

import { ApiError } from '../shared/http.js';
import type { AuthenticatedRequest } from '../shared/authenticated-request.js';

export interface OwnedResourceRepository<T> {
  findOwned(id: string, ownerId: string): Promise<T | null>;
}

/**
 * Returns 404 for both missing and foreign resources, preventing ownership disclosure.
 */
export function requireOwnership<T>(repository: OwnedResourceRepository<T>, parameter = 'id'): RequestHandler {
  return async (request, response, next) => {
    try {
      const resourceId = request.params[parameter];
      const ownerId = (request as AuthenticatedRequest).auth?.id;
      if (!resourceId || !ownerId) throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication is required.');
      const resource = await repository.findOwned(Array.isArray(resourceId) ? resourceId[0] : resourceId, ownerId);
      if (!resource) throw new ApiError(404, 'NOT_FOUND', 'Resource not found.');
      response.locals.ownedResource = resource;
      next();
    } catch (error) {
      next(error);
    }
  };
}
