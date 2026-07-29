import type { PrismaClient } from '../../generated/prisma/client.js';
import { PrismaOutfitRepository, type PhotoUrlResolver } from '../outfits/prisma.repository.js';
import type { Outfit } from '../outfits/service.js';
import type { Favorite, FavoriteGarment, FavoritesRepository, FavoriteListQuery, FavoriteTarget } from './service.js';

type DatabaseClient = PrismaClient;
const encodeCursor = (createdAt: Date, id: string) => Buffer.from(JSON.stringify({ createdAt: createdAt.toISOString(), id })).toString('base64url');
const decodeCursor = (cursor: string) => {
  try {
    const value = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')) as { createdAt?: string; id?: string };
    return value.createdAt && value.id && !Number.isNaN(Date.parse(value.createdAt)) ? { createdAt: new Date(value.createdAt), id: value.id } : null;
  } catch { return null; }
};

export class PrismaFavoritesRepository implements FavoritesRepository {
  private readonly outfits: PrismaOutfitRepository;

  public constructor(private readonly client: DatabaseClient, private readonly photoUrl: PhotoUrlResolver) {
    this.outfits = new PrismaOutfitRepository(client, photoUrl);
  }

  public async isFavoritable(userId: string, target: FavoriteTarget, id: string): Promise<boolean> {
    return target === 'garment'
      ? Boolean(await this.client.garment.findFirst({ where: { id, ownerId: userId, status: 'ACTIVE' }, select: { id: true } }))
      : Boolean(await this.client.outfit.findFirst({ where: { id, ownerId: userId }, select: { id: true } }));
  }

  public async add(userId: string, target: FavoriteTarget, id: string): Promise<Favorite> {
    if (target === 'garment') {
      const favorite = await this.client.garmentFavorite.upsert({ where: { userId_garmentId: { userId, garmentId: id } }, create: { userId, garmentId: id }, update: {} });
      return { userId, targetType: target, targetId: id, createdAt: favorite.createdAt };
    }
    const favorite = await this.client.outfitFavorite.upsert({ where: { userId_outfitId: { userId, outfitId: id } }, create: { userId, outfitId: id }, update: {} });
    return { userId, targetType: target, targetId: id, createdAt: favorite.createdAt };
  }

  public async remove(userId: string, target: FavoriteTarget, id: string): Promise<void> {
    if (target === 'garment') {
      await this.client.garmentFavorite.deleteMany({ where: { userId, garmentId: id } });
    } else {
      await this.client.outfitFavorite.deleteMany({ where: { userId, outfitId: id } });
    }
  }

  public async listGarments(userId: string, query: FavoriteListQuery): Promise<{ items: FavoriteGarment[]; nextCursor?: string }> {
    const cursor = query.cursor ? decodeCursor(query.cursor) : null;
    const rows = await this.client.garmentFavorite.findMany({
      where: { userId, ...(cursor ? { OR: [{ createdAt: { lt: cursor.createdAt } }, { createdAt: cursor.createdAt, garmentId: { lt: cursor.id } }] } : {}) },
      orderBy: [{ createdAt: 'desc' }, { garmentId: 'desc' }], take: query.limit + 1,
      include: { garment: { include: { photos: { orderBy: { position: 'asc' } } } } },
    });
    const hasMore = rows.length > query.limit; const page = rows.slice(0, query.limit);
    const items = await Promise.all(page.map(async ({ garment }) => ({
      id: garment.id, name: garment.name, category: garment.category, color: garment.color, isFavorite: true as const,
      photos: await Promise.all(garment.photos.map(async (photo) => ({ id: photo.id, url: await this.photoUrl(photo.objectKey), position: photo.position }))),
    })));
    const last = page.at(-1);
    return { items, ...(hasMore && last ? { nextCursor: encodeCursor(last.createdAt, last.garmentId) } : {}) };
  }

  public async listOutfits(userId: string, query: FavoriteListQuery): Promise<{ items: Outfit[]; nextCursor?: string }> {
    const cursor = query.cursor ? decodeCursor(query.cursor) : null;
    const rows = await this.client.outfitFavorite.findMany({
      where: { userId, ...(cursor ? { OR: [{ createdAt: { lt: cursor.createdAt } }, { createdAt: cursor.createdAt, outfitId: { lt: cursor.id } }] } : {}) },
      orderBy: [{ createdAt: 'desc' }, { outfitId: 'desc' }], take: query.limit + 1,
      include: { outfit: { include: { items: { orderBy: { position: 'asc' }, include: { garment: { include: { photos: { orderBy: { position: 'asc' } } } } } } } } },
    });
    const hasMore = rows.length > query.limit; const page = rows.slice(0, query.limit);
    const items = await Promise.all(page.map(async ({ outfit }) => ({ ...await this.outfits.toOutfit(outfit), isFavorite: true })));
    const last = page.at(-1);
    return { items, ...(hasMore && last ? { nextCursor: encodeCursor(last.createdAt, last.outfitId) } : {}) };
  }
}

export const createPrismaFavoritesRepository = (client: DatabaseClient, photoUrl: PhotoUrlResolver) => new PrismaFavoritesRepository(client, photoUrl);
