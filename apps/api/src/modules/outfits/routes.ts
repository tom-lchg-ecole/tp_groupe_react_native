import { Router } from 'express';
import { z } from 'zod';

import { asyncHandler } from '../../shared/http.js';
import type { CreateOutfitInput, OutfitsService, UpdateOutfitInput } from './service.js';

const idSchema = z.string().uuid();
const querySchema = z.object({ cursor: z.string().optional(), limit: z.coerce.number().int().min(1).max(100).default(20) });
const createSchema = z.object({
  name: z.string().trim().min(1).max(120),
  occasion: z.string().trim().min(1).max(64).nullable().optional(),
  visibility: z.enum(['private', 'published']).optional(),
  garmentIds: z.array(z.string().uuid()).min(1).max(50),
});
const updateSchema = createSchema.partial();

export const createOutfitsRouter = (service: OutfitsService): Router => {
  const router = Router();
  router.get('/', asyncHandler(async (request, response) => {
    const result = await service.list(request.auth!.id, querySchema.parse(request.query));
    response.json({ data: result.items, meta: { nextCursor: result.nextCursor ?? null } });
  }));
  router.post('/', asyncHandler(async (request, response) => {
    const outfit = await service.create(request.auth!.id, createSchema.parse(request.body) as CreateOutfitInput);
    response.status(201).json({ data: outfit });
  }));
  router.get('/:id', asyncHandler(async (request, response) => {
    response.json({ data: await service.get(request.auth!.id, idSchema.parse(request.params.id)) });
  }));
  router.patch('/:id', asyncHandler(async (request, response) => {
    const outfit = await service.update(request.auth!.id, idSchema.parse(request.params.id), updateSchema.parse(request.body) as UpdateOutfitInput);
    response.json({ data: outfit });
  }));
  router.delete('/:id', asyncHandler(async (request, response) => {
    await service.remove(request.auth!.id, idSchema.parse(request.params.id));
    response.status(204).send();
  }));
  return router;
};
