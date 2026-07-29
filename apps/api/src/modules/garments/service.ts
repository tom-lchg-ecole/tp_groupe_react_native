import { ApiError } from '../../shared/http.js';

export type GarmentStatus = 'active' | 'archived';

export type Garment = {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  color: string | null;
  size: string | null;
  brand: string | null;
  materials: string | null;
  season: string;
  warmth: number | null;
  waterproof: boolean;
  style: string | null;
  description: string | null;
  available: boolean;
  status: GarmentStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type CreateGarmentInput = Omit<Garment, 'id' | 'ownerId' | 'status' | 'createdAt' | 'updatedAt'>;
export type UpdateGarmentInput = Partial<CreateGarmentInput> & { status?: GarmentStatus };
export type GarmentListFilters = {
  cursor?: string;
  limit: number;
  status?: GarmentStatus;
  search?: string;
  category?: string;
  color?: string;
  season?: string;
  available?: boolean;
};

export interface GarmentRepository {
  create(ownerId: string, input: CreateGarmentInput): Promise<Garment>;
  findOwned(id: string, ownerId: string): Promise<Garment | null>;
  update(id: string, ownerId: string, input: UpdateGarmentInput): Promise<Garment | null>;
  list(ownerId: string, filters: GarmentListFilters): Promise<{ items: Garment[]; nextCursor?: string }>;
  hasOutfitReferences(id: string): Promise<boolean>;
  delete(id: string, ownerId: string): Promise<boolean>;
}

export class GarmentsService {
  public constructor(private readonly repository: GarmentRepository) {}

  public create(ownerId: string, input: CreateGarmentInput): Promise<Garment> {
    return this.repository.create(ownerId, input);
  }

  public list(ownerId: string, filters: GarmentListFilters): Promise<{ items: Garment[]; nextCursor?: string }> {
    return this.repository.list(ownerId, { ...filters, status: filters.status ?? 'active' });
  }

  public async get(ownerId: string, id: string): Promise<Garment> {
    const garment = await this.repository.findOwned(id, ownerId);
    if (!garment) throw new ApiError(404, 'NOT_FOUND', 'Garment not found.');
    return garment;
  }

  public async update(ownerId: string, id: string, input: UpdateGarmentInput): Promise<Garment> {
    const garment = await this.repository.update(id, ownerId, input);
    if (!garment) throw new ApiError(404, 'NOT_FOUND', 'Garment not found.');
    return garment;
  }

  public async remove(ownerId: string, id: string): Promise<void> {
    await this.get(ownerId, id);
    if (await this.repository.hasOutfitReferences(id)) {
      throw new ApiError(409, 'GARMENT_REFERENCED_BY_OUTFIT', 'A garment used by an outfit cannot be deleted. Archive it instead.');
    }
    const removed = await this.repository.delete(id, ownerId);
    if (!removed) throw new ApiError(404, 'NOT_FOUND', 'Garment not found.');
  }
}
