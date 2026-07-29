import type { PrismaClient } from '../../generated/prisma/client.js';
import { GarmentCategory, GarmentStatus, Season } from '../../generated/prisma/enums.js';
import type { Garment, GarmentListFilters, GarmentRepository, GarmentStatus as DomainGarmentStatus, CreateGarmentInput, UpdateGarmentInput } from './service.js';

const categoryMap = Object.fromEntries(Object.values(GarmentCategory).map((value) => [value.toLowerCase(), value])) as Record<string, GarmentCategory>;
const seasonMap = Object.fromEntries(Object.values(Season).map((value) => [value.toLowerCase(), value])) as Record<string, Season>;

const asCategory = (value: string): GarmentCategory => categoryMap[value.toLowerCase()]!;
const asSeason = (value: string): Season => seasonMap[value.toLowerCase()]!;
const asStatus = (value: DomainGarmentStatus): GarmentStatus => value === 'active' ? GarmentStatus.ACTIVE : GarmentStatus.ARCHIVED;
const fromStatus = (value: GarmentStatus): DomainGarmentStatus => value === GarmentStatus.ACTIVE ? 'active' : 'archived';

const toGarment = (garment: {
  id: string; ownerId: string; name: string; category: GarmentCategory; brand: string | null; size: string | null;
  materials: string | null; color: string | null; style: string | null; warmth: number | null; waterproof: boolean;
  description: string | null; season: Season; status: GarmentStatus; available: boolean; createdAt: Date; updatedAt: Date;
}): Garment => ({
  ...garment,
  category: garment.category.toLowerCase(),
  season: garment.season.toLowerCase(),
  status: fromStatus(garment.status),
});

type Cursor = { createdAt: string; id: string };
const encodeCursor = (garment: Pick<Garment, 'createdAt' | 'id'>) => Buffer.from(JSON.stringify({ createdAt: garment.createdAt.toISOString(), id: garment.id })).toString('base64url');
const decodeCursor = (cursor: string): Cursor | undefined => {
  try {
    const parsed = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')) as Cursor;
    return typeof parsed.id === 'string' && !Number.isNaN(Date.parse(parsed.createdAt)) ? parsed : undefined;
  } catch {
    return undefined;
  }
};

/** Prisma persistence adapter. It converts database enums to the camel-case API domain. */
export class PrismaGarmentRepository implements GarmentRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  async create(ownerId: string, input: CreateGarmentInput): Promise<Garment> {
    const garment = await this.prisma.garment.create({
      data: { ...input, ownerId, category: asCategory(input.category), season: asSeason(input.season) },
    });
    return toGarment(garment);
  }

  async findOwned(id: string, ownerId: string): Promise<Garment | null> {
    const garment = await this.prisma.garment.findFirst({ where: { id, ownerId } });
    return garment ? toGarment(garment) : null;
  }

  async update(id: string, ownerId: string, input: UpdateGarmentInput): Promise<Garment | null> {
    const { category, season, status, ...rest } = input;
    const updated = await this.prisma.garment.updateMany({
      where: { id, ownerId },
      data: {
        ...rest,
        ...(category === undefined ? {} : { category: asCategory(category) }),
        ...(season === undefined ? {} : { season: asSeason(season) }),
        ...(status === undefined ? {} : { status: asStatus(status) }),
      },
    });
    return updated.count === 1 ? this.findOwned(id, ownerId) : null;
  }

  async list(ownerId: string, filters: GarmentListFilters): Promise<{ items: Garment[]; nextCursor?: string }> {
    const cursor = filters.cursor ? decodeCursor(filters.cursor) : undefined;
    const records = await this.prisma.garment.findMany({
      where: {
        ownerId,
        status: asStatus(filters.status ?? 'active'),
        ...(filters.search ? { name: { contains: filters.search, mode: 'insensitive' } } : {}),
        ...(filters.category ? { category: asCategory(filters.category) } : {}),
        ...(filters.color ? { color: { equals: filters.color, mode: 'insensitive' } } : {}),
        ...(filters.season ? { season: asSeason(filters.season) } : {}),
        ...(filters.available === undefined ? {} : { available: filters.available }),
        ...(cursor ? { OR: [
          { createdAt: { lt: new Date(cursor.createdAt) } },
          { createdAt: new Date(cursor.createdAt), id: { lt: cursor.id } },
        ] } : {}),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: filters.limit + 1,
    });
    const items = records.slice(0, filters.limit).map(toGarment);
    return { items, ...(records.length > filters.limit && items.length > 0 ? { nextCursor: encodeCursor(items.at(-1)!) } : {}) };
  }

  async hasOutfitReferences(id: string): Promise<boolean> {
    return (await this.prisma.outfitGarment.count({ where: { garmentId: id } })) > 0;
  }

  async delete(id: string, ownerId: string): Promise<boolean> {
    return (await this.prisma.garment.deleteMany({ where: { id, ownerId } })).count === 1;
  }
}
