import { Router } from 'express';
import { z } from 'zod';
import { createGarmentSchema, garmentFiltersSchema, updateGarmentSchema } from '@projet-dressing/contracts';

import type { AuthenticatedRequest } from '../../shared/authenticated-request.js';
import { asyncHandler } from '../../shared/http.js';
import type { GarmentsService } from './service.js';

const idSchema = z.string().uuid();
const querySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['active', 'archived']).optional(),
  category: z.string().trim().min(1).max(64).optional(),
  color: z.string().trim().min(1).max(64).optional(),
  season: z.string().trim().min(1).max(32).optional(),
  available: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
});
const garmentInputSchema = createGarmentSchema;
const garmentUpdateSchema = updateGarmentSchema;

export const createGarmentsRouter = (service: GarmentsService): Router => {
  const router = Router();

  router.get('/', asyncHandler(async (request: AuthenticatedRequest, response) => {
    const query = { ...querySchema.parse(request.query), ...garmentFiltersSchema.parse(request.query) } as z.output<typeof querySchema> & { limit: number };
    const result = await service.list(request.auth.id, query);
    response.json({ data: result.items, meta: { nextCursor: result.nextCursor ?? null } });
  }));
  router.post('/', asyncHandler(async (request: AuthenticatedRequest, response) => {
    const input = garmentInputSchema.parse(request.body) as z.output<typeof garmentInputSchema> & { name: string; category: string; season: string; waterproof: boolean; available: boolean };
    const garment = await service.create(request.auth.id, input);
    response.status(201).json({ data: garment });
  }));
  router.get('/:id', asyncHandler(async (request: AuthenticatedRequest, response) => {
    const garment = await service.get(request.auth.id, idSchema.parse(request.params.id));
    response.json({ data: garment });
  }));
  router.patch('/:id', asyncHandler(async (request: AuthenticatedRequest, response) => {
    const garment = await service.update(request.auth.id, idSchema.parse(request.params.id), garmentUpdateSchema.parse(request.body));
    response.json({ data: garment });
  }));
  router.delete('/:id', asyncHandler(async (request: AuthenticatedRequest, response) => {
    await service.remove(request.auth.id, idSchema.parse(request.params.id));
    response.status(204).send();
  }));
  return router;
};
