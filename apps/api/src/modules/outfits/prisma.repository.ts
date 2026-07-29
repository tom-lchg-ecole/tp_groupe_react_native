import type { PrismaClient } from '../../generated/prisma/client.js';
import { OutfitVisibility as PrismaOutfitVisibility } from '../../generated/prisma/enums.js';
import type { OutfitRepository, Outfit, OutfitListQuery, CreateOutfitInput, UpdateOutfitInput } from './service.js';

export type PhotoUrlResolver = (objectKey: string) => Promise<string>;
type DatabaseClient = PrismaClient;

const encodeCursor = (createdAt: Date, id: string) => Buffer.from(JSON.stringify({ createdAt: createdAt.toISOString(), id })).toString('base64url');
const decodeCursor = (cursor: string) => {
  try {
    const value = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')) as { createdAt?: string; id?: string };
    if (!value.createdAt || !value.id || Number.isNaN(Date.parse(value.createdAt))) throw new Error('invalid');
    return { createdAt: new Date(value.createdAt), id: value.id };
  } catch {
    return null;
  }
};
const visibilityFromDb = (visibility: PrismaOutfitVisibility): Outfit['visibility'] => visibility === 'PUBLISHED' ? 'published' : 'private';
const visibilityToDb = (visibility: Outfit['visibility'] | undefined) => visibility === 'published' ? PrismaOutfitVisibility.PUBLISHED : PrismaOutfitVisibility.PRIVATE;

const outfitInclude = {
  items: {
    orderBy: { position: 'asc' as const },
    include: { garment: { include: { photos: { orderBy: { position: 'asc' as const } } } } },
  },
} as const;

export class PrismaOutfitRepository implements OutfitRepository {
  public constructor(private readonly client: DatabaseClient, readonly photoUrl: PhotoUrlResolver) {}

  public transaction<T>(operation: (repository: OutfitRepository) => Promise<T>): Promise<T> {
    return this.client.$transaction(async (transaction) => operation(new PrismaOutfitRepository(transaction as unknown as DatabaseClient, this.photoUrl)));
  }

  public countComposableGarments(ownerId: string, garmentIds: string[]): Promise<number> {
    return this.client.garment.count({ where: { ownerId, id: { in: garmentIds }, status: 'ACTIVE' } });
  }

  public async create(ownerId: string, input: Omit<CreateOutfitInput, 'garmentIds'>, garmentIds: string[]): Promise<Outfit> {
    const outfit = await this.client.outfit.create({
      data: {
        ownerId,
        name: input.name,
        occasion: input.occasion ?? null,
        visibility: visibilityToDb(input.visibility),
        items: { create: garmentIds.map((garmentId, position) => ({ garmentId, position })) },
      },
      include: outfitInclude,
    });
    return this.toOutfit(outfit);
  }

  public async findOwned(id: string, ownerId: string, options?: { isFavoriteFor?: string }): Promise<Outfit | null> {
    const outfit = await this.client.outfit.findFirst({ where: { id, ownerId }, include: outfitInclude });
    if (!outfit) return null;
    const result = await this.toOutfit(outfit);
    if (options?.isFavoriteFor) {
      result.isFavorite = Boolean(await this.client.outfitFavorite.findUnique({
        where: { userId_outfitId: { userId: options.isFavoriteFor, outfitId: id } }, select: { userId: true },
      }));
    }
    return result;
  }

  public async listOwned(ownerId: string, query: OutfitListQuery): Promise<{ items: Outfit[]; nextCursor?: string }> {
    const cursor = query.cursor ? decodeCursor(query.cursor) : null;
    const rows = await this.client.outfit.findMany({
      where: {
        ownerId,
        ...(cursor ? { OR: [{ createdAt: { lt: cursor.createdAt } }, { createdAt: cursor.createdAt, id: { lt: cursor.id } }] } : {}),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
      include: outfitInclude,
    });
    const hasMore = rows.length > query.limit;
    const page = rows.slice(0, query.limit);
    const favoriteIds = new Set((await this.client.outfitFavorite.findMany({
      where: { userId: ownerId, outfitId: { in: page.map((outfit) => outfit.id) } }, select: { outfitId: true },
    })).map((favorite) => favorite.outfitId));
    const items = await Promise.all(page.map(async (outfit) => ({ ...await this.toOutfit(outfit), isFavorite: favoriteIds.has(outfit.id) })));
    const last = page.at(-1);
    return { items, ...(hasMore && last ? { nextCursor: encodeCursor(last.createdAt, last.id) } : {}) };
  }

  public async update(id: string, ownerId: string, input: Omit<UpdateOutfitInput, 'garmentIds'>, garmentIds?: string[]): Promise<Outfit | null> {
    const exists = await this.client.outfit.findFirst({ where: { id, ownerId }, select: { id: true } });
    if (!exists) return null;
    const outfit = await this.client.outfit.update({
      where: { id },
      data: {
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(input.occasion === undefined ? {} : { occasion: input.occasion }),
        ...(input.visibility === undefined ? {} : { visibility: visibilityToDb(input.visibility) }),
        ...(garmentIds ? { items: { deleteMany: {}, create: garmentIds.map((garmentId, position) => ({ garmentId, position })) } } : {}),
      },
      include: outfitInclude,
    });
    return this.toOutfit(outfit);
  }

  public async delete(id: string, ownerId: string): Promise<boolean> {
    const deleted = await this.client.outfit.deleteMany({ where: { id, ownerId } });
    return deleted.count === 1;
  }

  /** Converts ORM objects to safe transport DTOs and never returns MinIO object keys. */
  public async toOutfit(outfit: any): Promise<Outfit> {
    return {
      id: outfit.id,
      ownerId: outfit.ownerId,
      name: outfit.name,
      occasion: outfit.occasion,
      visibility: visibilityFromDb(outfit.visibility),
      shareId: outfit.shareId,
      createdAt: outfit.createdAt,
      updatedAt: outfit.updatedAt,
      items: await Promise.all(outfit.items.map(async (item: any) => ({
        garmentId: item.garmentId,
        position: item.position,
        garment: {
          id: item.garment.id,
          name: item.garment.name,
          category: item.garment.category,
          color: item.garment.color,
          photos: await Promise.all(item.garment.photos.map(async (photo: any) => ({
            id: photo.id,
            url: await this.photoUrl(photo.objectKey),
            position: photo.position,
          }))),
        },
      }))),
    };
  }
}

export const createPrismaOutfitRepository = (client: DatabaseClient, photoUrl: PhotoUrlResolver) => new PrismaOutfitRepository(client, photoUrl);
