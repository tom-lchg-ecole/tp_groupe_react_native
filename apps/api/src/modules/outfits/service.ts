import { ApiError } from '../../shared/http.js';

export type OutfitVisibility = 'private' | 'published';

/** Safe garment projection: never contains ownership, storage keys or private metadata. */
export type OutfitGarment = {
  id: string;
  name: string;
  category: string;
  color: string | null;
  photos: Array<{ id: string; url: string; position: number }>;
};

export type OutfitItem = { garmentId: string; position: number; garment: OutfitGarment };
export type Outfit = {
  id: string;
  ownerId: string;
  name: string;
  occasion: string | null;
  visibility: OutfitVisibility;
  shareId: string | null;
  items: OutfitItem[];
  createdAt: Date;
  updatedAt: Date;
  isFavorite?: boolean;
};

export type CreateOutfitInput = {
  name: string;
  occasion?: string | null;
  visibility?: OutfitVisibility;
  garmentIds: string[];
};
export type UpdateOutfitInput = Partial<Omit<CreateOutfitInput, 'garmentIds'>> & { garmentIds?: string[] };
export type OutfitListQuery = { cursor?: string; limit: number };

export interface OutfitRepository {
  transaction<T>(operation: (repository: OutfitRepository) => Promise<T>): Promise<T>;
  /** Returns only active garments owned by ownerId; callers compare the count to reject all invalid IDs. */
  countComposableGarments(ownerId: string, garmentIds: string[]): Promise<number>;
  create(ownerId: string, input: Omit<CreateOutfitInput, 'garmentIds'>, garmentIds: string[]): Promise<Outfit>;
  findOwned(id: string, ownerId: string, options?: { isFavoriteFor?: string }): Promise<Outfit | null>;
  listOwned(ownerId: string, query: OutfitListQuery): Promise<{ items: Outfit[]; nextCursor?: string }>;
  update(id: string, ownerId: string, input: Omit<UpdateOutfitInput, 'garmentIds'>, garmentIds?: string[]): Promise<Outfit | null>;
  delete(id: string, ownerId: string): Promise<boolean>;
}

const uniqueIds = (ids: string[]) => [...new Set(ids)];

export class OutfitsService {
  public constructor(private readonly repository: OutfitRepository) {}

  private async assertComposable(ownerId: string, garmentIds: string[]): Promise<void> {
    const uniqueGarmentIds = uniqueIds(garmentIds);
    if (uniqueGarmentIds.length !== garmentIds.length) {
      throw new ApiError(400, 'DUPLICATE_GARMENT', 'An outfit cannot contain a garment more than once.');
    }
    if (uniqueGarmentIds.length === 0) {
      throw new ApiError(400, 'EMPTY_OUTFIT', 'An outfit must contain at least one garment.');
    }
    const count = await this.repository.countComposableGarments(ownerId, uniqueGarmentIds);
    if (count !== uniqueGarmentIds.length) {
      throw new ApiError(422, 'INVALID_OUTFIT_COMPOSITION', 'Every garment must exist, belong to you, and be active.');
    }
  }

  public create(ownerId: string, input: CreateOutfitInput): Promise<Outfit> {
    return this.repository.transaction(async (repository) => {
      const service = new OutfitsService(repository);
      await service.assertComposable(ownerId, input.garmentIds);
      return repository.create(ownerId, {
        name: input.name,
        occasion: input.occasion ?? null,
        visibility: input.visibility ?? 'private',
      }, input.garmentIds);
    });
  }

  public async get(ownerId: string, id: string): Promise<Outfit> {
    const outfit = await this.repository.findOwned(id, ownerId, { isFavoriteFor: ownerId });
    if (!outfit) throw new ApiError(404, 'NOT_FOUND', 'Outfit not found.');
    return outfit;
  }

  public list(ownerId: string, query: OutfitListQuery): Promise<{ items: Outfit[]; nextCursor?: string }> {
    return this.repository.listOwned(ownerId, query);
  }

  public update(ownerId: string, id: string, input: UpdateOutfitInput): Promise<Outfit> {
    return this.repository.transaction(async (repository) => {
      const service = new OutfitsService(repository);
      if (input.garmentIds) await service.assertComposable(ownerId, input.garmentIds);
      const { garmentIds, ...update } = input;
      const outfit = await repository.update(id, ownerId, update, garmentIds);
      if (!outfit) throw new ApiError(404, 'NOT_FOUND', 'Outfit not found.');
      return outfit;
    });
  }

  public async remove(ownerId: string, id: string): Promise<void> {
    if (!(await this.repository.delete(id, ownerId))) throw new ApiError(404, 'NOT_FOUND', 'Outfit not found.');
  }
}
