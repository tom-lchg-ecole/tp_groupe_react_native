import { Router } from 'express';
import { z } from 'zod';

import { asyncHandler } from '../../shared/http.js';
import type { SharingService } from './service.js';

const idSchema = z.string().uuid();
const shareIdSchema = z.string().min(20).max(128);
const shareSchema = z.object({ rotate: z.boolean().optional() });

export const createSharingRouter = (service: SharingService): Router => {
  const router = Router();
  router.post('/outfits/:id/share', asyncHandler(async (request, response) => {
    response.json({ data: await service.publish(request.auth!.id, idSchema.parse(request.params.id), shareSchema.parse(request.body).rotate) });
  }));
  router.post('/outfits/:id/share/rotate', asyncHandler(async (request, response) => {
    response.json({ data: await service.rotate(request.auth!.id, idSchema.parse(request.params.id)) });
  }));
  router.delete('/outfits/:id/share', asyncHandler(async (request, response) => {
    response.json({ data: await service.unpublish(request.auth!.id, idSchema.parse(request.params.id)) });
  }));
  router.get('/shared/:shareId', asyncHandler(async (request, response) => {
    response.json({ data: await service.getPublic(shareIdSchema.parse(request.params.shareId)) });
  }));
  return router;
};
