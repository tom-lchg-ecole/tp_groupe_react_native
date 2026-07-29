import type { PrismaClient } from '../../generated/prisma/client.js';
import type { GarmentPhoto, GarmentPhotoRepository } from './service.js';

const toPhoto = (photo: {
  id: string; garmentId: string; objectKey: string; mimeType: string; sizeBytes: number; position: number; createdAt: Date;
}): GarmentPhoto => photo;

/** Prisma adapter; the transaction makes the cap/position check contiguous with metadata insertion. */
export class PrismaGarmentPhotoRepository implements GarmentPhotoRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  async findGarmentOwned(garmentId: string, ownerId: string): Promise<{ id: string } | null> {
    return this.prisma.garment.findFirst({ where: { id: garmentId, ownerId }, select: { id: true } });
  }

  async findByObjectKey(garmentId: string, objectKey: string): Promise<GarmentPhoto | null> {
    const photo = await this.prisma.garmentPhoto.findUnique({ where: { garmentId_objectKey: { garmentId, objectKey } } });
    return photo ? toPhoto(photo) : null;
  }

  count(garmentId: string): Promise<number> {
    return this.prisma.garmentPhoto.count({ where: { garmentId } });
  }

  async list(garmentId: string): Promise<GarmentPhoto[]> {
    return (await this.prisma.garmentPhoto.findMany({ where: { garmentId }, orderBy: { position: 'asc' } })).map(toPhoto);
  }

  async create(input: Omit<GarmentPhoto, 'id' | 'createdAt' | 'position'>, options: { maxPhotos: number } = { maxPhotos: 8 }): Promise<GarmentPhoto> {
    return this.prisma.$transaction(async (transaction) => {
      const existing = await transaction.garmentPhoto.findUnique({
        where: { garmentId_objectKey: { garmentId: input.garmentId, objectKey: input.objectKey } },
      });
      if (existing) return toPhoto(existing);
      const count = await transaction.garmentPhoto.count({ where: { garmentId: input.garmentId } });
      if (count >= options.maxPhotos) throw new Error('GARMENT_PHOTO_LIMIT_REACHED');
      const last = await transaction.garmentPhoto.findFirst({
        where: { garmentId: input.garmentId }, orderBy: { position: 'desc' }, select: { position: true },
      });
      return toPhoto(await transaction.garmentPhoto.create({ data: { ...input, position: (last?.position ?? -1) + 1 } }));
    });
  }

  async delete(id: string, garmentId: string): Promise<GarmentPhoto | null> {
    const photo = await this.prisma.garmentPhoto.findFirst({ where: { id, garmentId } });
    if (!photo) return null;
    await this.prisma.garmentPhoto.delete({ where: { id } });
    return toPhoto(photo);
  }
}
