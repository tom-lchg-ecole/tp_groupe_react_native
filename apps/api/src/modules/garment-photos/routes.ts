import { Router } from 'express';
import { z } from 'zod';

import type { AuthenticatedRequest } from '../../shared/authenticated-request.js';
import { asyncHandler } from '../../shared/http.js';
import { serializeGarmentPhoto, serializeGarmentPhotos } from './serializers.js';
import type { GarmentPhotosService } from './service.js';
import type { ObjectStorage } from '../../infrastructure/storage/minio.js';

const paramsSchema = z.object({ garmentId: z.string().uuid(), photoId: z.string().uuid().optional() });
const uploadSchema = z.object({
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  sizeBytes: z.number().int().min(1).max(20 * 1024 * 1024),
});
const confirmSchema = uploadSchema.extend({ objectKey: z.string().min(1).max(512) });

export const createGarmentPhotosRouter = (service: GarmentPhotosService, storage: ObjectStorage): Router => {
  const router = Router({ mergeParams: true });
  router.get('/', asyncHandler(async (request: AuthenticatedRequest, response) => {
    const { garmentId } = paramsSchema.parse(request.params);
    const photos = await service.list(request.auth.id, garmentId);
    response.json({ data: await serializeGarmentPhotos(photos, storage) });
  }));
  router.post('/presign', asyncHandler(async (request: AuthenticatedRequest, response) => {
    const { garmentId } = paramsSchema.parse(request.params);
    const upload = uploadSchema.parse(request.body) as z.output<typeof uploadSchema> & { mimeType: string; sizeBytes: number };
    const presigned = await service.presign(request.auth.id, { garmentId, ...upload });
    response.status(201).json({ data: presigned });
  }));
  router.post('/confirm', asyncHandler(async (request: AuthenticatedRequest, response) => {
    const { garmentId } = paramsSchema.parse(request.params);
    const upload = confirmSchema.parse(request.body) as z.output<typeof confirmSchema> & { mimeType: string; sizeBytes: number; objectKey: string };
    const photo = await service.confirm(request.auth.id, { garmentId, ...upload });
    response.status(201).json({ data: await serializeGarmentPhoto(photo, storage) });
  }));
  router.delete('/:photoId', asyncHandler(async (request: AuthenticatedRequest, response) => {
    const { garmentId, photoId } = paramsSchema.parse(request.params);
    await service.remove(request.auth.id, garmentId, photoId!);
    response.status(204).send();
  }));
  return router;
};
