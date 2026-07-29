import type { ObjectStorage } from '../../infrastructure/storage/minio.js';
import type { GarmentPhoto } from './service.js';

export type SerializedGarmentPhoto = {
  id: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  position: number;
  createdAt: string;
};

/** Resolves private object keys only at response time; callers must never expose objectKey. */
export const serializeGarmentPhoto = async (photo: GarmentPhoto, storage: ObjectStorage): Promise<SerializedGarmentPhoto> => ({
  id: photo.id,
  url: await storage.createGetUrl({ key: photo.objectKey }),
  mimeType: photo.mimeType,
  sizeBytes: photo.sizeBytes,
  position: photo.position,
  createdAt: photo.createdAt.toISOString(),
});

export const serializeGarmentPhotos = (photos: GarmentPhoto[], storage: ObjectStorage) =>
  Promise.all(photos.map((photo) => serializeGarmentPhoto(photo, storage)));
