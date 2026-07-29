import { randomUUID } from 'node:crypto';

import type { ObjectStorage } from '../../infrastructure/storage/minio.js';
import { ApiError } from '../../shared/http.js';

const MAX_BYTES = 20 * 1024 * 1024;
const MAX_PHOTOS_PER_GARMENT = 8;
const mediaByMime = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const;

export const allowedGarmentPhotoMimeTypes = Object.keys(mediaByMime) as Array<keyof typeof mediaByMime>;
export const maxGarmentPhotoBytes = MAX_BYTES;
export const maxGarmentPhotosPerGarment = MAX_PHOTOS_PER_GARMENT;

export type GarmentPhotoMediaTypes = Readonly<Record<string, string>>;
export type GarmentPhotosServiceOptions = {
  maxBytes?: number;
  maxPhotos?: number;
  mediaTypes?: GarmentPhotoMediaTypes;
};

const defaultOptions: Required<GarmentPhotosServiceOptions> = {
  maxBytes: MAX_BYTES,
  maxPhotos: MAX_PHOTOS_PER_GARMENT,
  mediaTypes: mediaByMime,
};

export type GarmentPhoto = {
  id: string;
  garmentId: string;
  objectKey: string;
  mimeType: string;
  sizeBytes: number;
  position: number;
  createdAt: Date;
};

export interface GarmentPhotoRepository {
  findGarmentOwned(garmentId: string, ownerId: string): Promise<{ id: string } | null>;
  findByObjectKey(garmentId: string, objectKey: string): Promise<GarmentPhoto | null>;
  count(garmentId: string): Promise<number>;
  list(garmentId: string): Promise<GarmentPhoto[]>;
  /** Must atomically check the photo-count cap and make object keys unique. */
  create(input: Omit<GarmentPhoto, 'id' | 'createdAt' | 'position'>, options?: { maxPhotos: number }): Promise<GarmentPhoto>;
  delete(id: string, garmentId: string): Promise<GarmentPhoto | null>;
}

export type PresignPhotoInput = { garmentId: string; mimeType: string; sizeBytes: number };

export class GarmentPhotosService {
  public constructor(
    private readonly repository: GarmentPhotoRepository,
    private readonly storage: ObjectStorage,
    options: GarmentPhotosServiceOptions = {},
  ) {
    this.options = {
      maxBytes: options.maxBytes ?? defaultOptions.maxBytes,
      maxPhotos: options.maxPhotos ?? defaultOptions.maxPhotos,
      mediaTypes: options.mediaTypes ?? defaultOptions.mediaTypes,
    };
  }

  private readonly options: Required<GarmentPhotosServiceOptions>;

  public async presign(ownerId: string, input: PresignPhotoInput): Promise<{ objectKey: string; uploadUrl: string; expiresIn: number }> {
    await this.assertOwnedGarment(ownerId, input.garmentId);
    const extension = this.validateUpload(input.mimeType, input.sizeBytes);
    const objectKey = this.createObjectKey(ownerId, input.garmentId, extension);
    const uploadUrl = await this.storage.createPutUrl({ key: objectKey, contentType: input.mimeType });
    return { objectKey, uploadUrl, expiresIn: 900 };
  }

  public async confirm(ownerId: string, input: PresignPhotoInput & { objectKey: string }): Promise<GarmentPhoto> {
    await this.assertOwnedGarment(ownerId, input.garmentId);
    this.validateUpload(input.mimeType, input.sizeBytes);
    this.assertObjectKey(ownerId, input.garmentId, input.objectKey, input.mimeType);

    const existing = await this.repository.findByObjectKey(input.garmentId, input.objectKey);
    if (existing) return existing;
    if (await this.repository.count(input.garmentId) >= this.options.maxPhotos) {
      throw new ApiError(422, 'GARMENT_PHOTO_LIMIT_REACHED', `A garment can have at most ${this.options.maxPhotos} photos.`);
    }

    const object = await this.storage.headObject(input.objectKey);
    if (!object) throw new ApiError(422, 'UPLOAD_NOT_FOUND', 'The uploaded photo was not found.');
    if (object.contentLength !== input.sizeBytes || object.contentLength > this.options.maxBytes) {
      throw new ApiError(422, 'INVALID_UPLOAD_SIZE', 'The uploaded photo size is invalid.');
    }
    if (object.contentType !== input.mimeType || !this.isAllowedMimeType(object.contentType)) {
      throw new ApiError(422, 'INVALID_UPLOAD_MIME_TYPE', 'The uploaded photo MIME type is invalid.');
    }

    try {
      return await this.repository.create({
        garmentId: input.garmentId,
        objectKey: input.objectKey,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
      }, { maxPhotos: this.options.maxPhotos });
    } catch (error) {
      // A concurrent confirmation can win after our first idempotency lookup.
      // In that case the shared object is now referenced and must be retained.
      const concurrentlyCreated = await this.repository.findByObjectKey(input.garmentId, input.objectKey);
      if (concurrentlyCreated) return concurrentlyCreated;
      // A DB failure must not leave a user-uploaded object indefinitely orphaned.
      await this.storage.deleteObject(input.objectKey).catch(() => undefined);
      throw error;
    }
  }

  public async list(ownerId: string, garmentId: string): Promise<GarmentPhoto[]> {
    await this.assertOwnedGarment(ownerId, garmentId);
    return this.repository.list(garmentId);
  }

  public async remove(ownerId: string, garmentId: string, photoId: string): Promise<void> {
    await this.assertOwnedGarment(ownerId, garmentId);
    const photo = await this.repository.delete(photoId, garmentId);
    if (!photo) throw new ApiError(404, 'NOT_FOUND', 'Garment photo not found.');
    await this.storage.deleteObject(photo.objectKey);
  }

  /** Safe hook for a scheduled orphan-cleaner: only delete this owner's unreferenced upload keys. */
  public async cleanupUnconfirmed(ownerId: string, garmentId: string, objectKeys: string[]): Promise<void> {
    await this.assertOwnedGarment(ownerId, garmentId);
    await Promise.all(objectKeys.map(async (objectKey) => {
      const extension = objectKey.split('.').at(-1);
      const mimeType = Object.entries(this.options.mediaTypes).find(([, value]) => value === extension)?.[0] ?? '';
      if (!mimeType) return;
      try {
        this.assertObjectKey(ownerId, garmentId, objectKey, mimeType);
        if (!await this.repository.findByObjectKey(garmentId, objectKey)) await this.storage.deleteObject(objectKey);
      } catch {
        // Cleanup is best effort; a later run can retry transient storage failures.
      }
    }));
  }

  private async assertOwnedGarment(ownerId: string, garmentId: string): Promise<void> {
    if (!await this.repository.findGarmentOwned(garmentId, ownerId)) {
      throw new ApiError(404, 'NOT_FOUND', 'Garment not found.');
    }
  }

  private validateUpload(mimeType: string, sizeBytes: number): string {
    if (!this.isAllowedMimeType(mimeType)) {
      throw new ApiError(422, 'UNSUPPORTED_MEDIA_TYPE', 'The photo MIME type is not supported.');
    }
    if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 1 || sizeBytes > this.options.maxBytes) {
      throw new ApiError(422, 'INVALID_UPLOAD_SIZE', `Photo size must be between 1 byte and ${this.options.maxBytes} bytes.`);
    }
    return this.options.mediaTypes[mimeType]!;
  }

  private createObjectKey(ownerId: string, garmentId: string, extension: string): string {
    return `users/${ownerId}/garments/${garmentId}/${randomUUID()}.${extension}`;
  }

  private assertObjectKey(ownerId: string, garmentId: string, objectKey: string, mimeType: string): void {
    const extension = this.options.mediaTypes[mimeType];
    const prefix = `users/${ownerId}/garments/${garmentId}/`;
    const validName = new RegExp(`^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\.${extension}$`, 'i');
    if (!objectKey.startsWith(prefix) || !validName.test(objectKey.slice(prefix.length))) {
      throw new ApiError(422, 'INVALID_OBJECT_KEY', 'The upload object key is invalid.');
    }
  }

  private isAllowedMimeType(value: string | undefined): value is string {
    return value !== undefined && Object.hasOwn(this.options.mediaTypes, value);
  }
}
