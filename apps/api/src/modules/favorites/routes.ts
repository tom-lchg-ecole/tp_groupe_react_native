import { Router } from 'express';
import { z } from 'zod';

import { asyncHandler } from '../../shared/http.js';
import type { FavoriteTarget, FavoritesService } from './service.js';

const paramsSchema = z.object({ target: z.enum(['garment', 'outfit']), id: z.string().uuid() });
const querySchema = z.object({
  target: z.enum(['garment', 'outfit']),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createFavoritesRouter = (service: FavoritesService): Router => {
  const router = Router();
  router.put('/:target/:id', asyncHandler(async (request, response) => {
    const { target, id } = paramsSchema.parse(request.params);
    response.json({ data: await service.add(request.auth!.id, target, id) });
  }));
  router.delete('/:target/:id', asyncHandler(async (request, response) => {
    const { target, id } = paramsSchema.parse(request.params);
    await service.remove(request.auth!.id, target, id);
    response.status(204).send();
  }));
  router.get('/', asyncHandler(async (request, response) => {
    const { target, cursor, limit } = querySchema.parse(request.query);
    const result = await service.list(request.auth!.id, target as FavoriteTarget, { cursor, limit });
    response.json({ data: result.items, meta: { nextCursor: result.nextCursor ?? null } });
  }));
  return router;
};
