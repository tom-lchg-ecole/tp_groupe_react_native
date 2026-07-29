import type { PrismaClient } from '../../generated/prisma/client.js';
import { PrismaOutfitRepository, type PhotoUrlResolver } from '../outfits/prisma.repository.js';
import type { Outfit } from '../outfits/service.js';
import type { SharingRepository } from './service.js';

type DatabaseClient = PrismaClient;

export class PrismaSharingRepository implements SharingRepository {
  private readonly outfits: PrismaOutfitRepository;

  public constructor(private readonly client: DatabaseClient, photoUrl: PhotoUrlResolver) {
    this.outfits = new PrismaOutfitRepository(client, photoUrl);
  }

  public transaction<T>(operation: (repository: SharingRepository) => Promise<T>): Promise<T> {
    return this.client.$transaction(async (transaction) => operation(new PrismaSharingRepository(transaction as unknown as DatabaseClient, this.outfits.photoUrl)));
  }

  public findOwned(id: string, ownerId: string): Promise<Outfit | null> {
    return this.outfits.findOwned(id, ownerId);
  }

  public async publish(id: string, ownerId: string, shareId: string): Promise<Outfit | null> {
    const result = await this.client.outfit.updateMany({ where: { id, ownerId }, data: { visibility: 'PUBLISHED', shareId } });
    return result.count ? this.outfits.findOwned(id, ownerId) : null;
  }

  public async unpublish(id: string, ownerId: string): Promise<Outfit | null> {
    const result = await this.client.outfit.updateMany({ where: { id, ownerId }, data: { visibility: 'PRIVATE', shareId: null } });
    return result.count ? this.outfits.findOwned(id, ownerId) : null;
  }

  public async findPublishedByShareId(shareId: string): Promise<Outfit | null> {
    const row = await this.client.outfit.findFirst({
      where: { shareId, visibility: 'PUBLISHED' },
      include: { items: { orderBy: { position: 'asc' }, include: { garment: { include: { photos: { orderBy: { position: 'asc' } } } } } } },
    });
    return row ? this.outfits.toOutfit(row) : null;
  }
}

export const createPrismaSharingRepository = (client: DatabaseClient, photoUrl: PhotoUrlResolver) => new PrismaSharingRepository(client, photoUrl);
