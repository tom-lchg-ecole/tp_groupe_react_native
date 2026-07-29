import { apiClient } from './client';
import type {
  Favorite,
  FavoriteGarmentProjection,
  Garment,
  GarmentCategory,
  GarmentPhoto,
  GarmentStatus,
  Page,
  Season,
} from './types';

type Envelope<T> = { data: T };

export interface GarmentFilters {
  search?: string;
  category?: GarmentCategory;
  status?: GarmentStatus;
  season?: Season;
  color?: string;
  sort?: 'recent' | 'name';
}

export type GarmentInput = Omit<
  Garment,
  'id' | 'ownerId' | 'photos' | 'createdAt' | 'updatedAt' | 'status' | 'isFavorite'
>;

type GarmentResponse = Omit<Garment, 'photos' | 'isFavorite'>;

function queryString(parameters: Record<string, string | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(parameters)) {
    if (value !== undefined) query.set(key, value);
  }
  const encoded = query.toString();
  return encoded ? `?${encoded}` : '';
}

async function listAllPages<T>(path: string, parameters: Record<string, string | undefined> = {}): Promise<T[]> {
  const items: T[] = [];
  let cursor: string | undefined;
  do {
    const page = await apiClient.request<Page<T>>(`${path}${queryString({ ...parameters, cursor, limit: '100' })}`);
    items.push(...page.data);
    cursor = page.meta.nextCursor ?? undefined;
  } while (cursor);
  return items;
}

function toGarment(garment: GarmentResponse): Garment {
  return { ...garment, photos: [] };
}

/** Reads the garment collection and preserves the mobile search/filter presentation semantics. */
export async function listGarments(filters: GarmentFilters = {}): Promise<Garment[]> {
  // Search, season and sort are applied locally because the current API search/filter projections
  // are intentionally narrower than the existing mobile experience.
  let result = (await listAllPages<GarmentResponse>('/garments', {
    status: filters.status,
    category: filters.category,
    color: filters.color,
  })).map(toGarment);

  if (filters.season) result = result.filter((garment) => garment.season === filters.season || garment.season === 'all');
  if (filters.search) {
    const search = filters.search.toLocaleLowerCase();
    result = result.filter((garment) =>
      garment.name.toLocaleLowerCase().includes(search) ||
      garment.brand?.toLocaleLowerCase().includes(search) ||
      garment.style?.toLocaleLowerCase().includes(search),
    );
  }
  if (filters.sort === 'name') result.sort((left, right) => left.name.localeCompare(right.name));
  else result.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  return result;
}

export async function getGarment(id: string): Promise<Garment> {
  const response = await apiClient.request<Envelope<GarmentResponse>>(`/garments/${id}`);
  return toGarment(response.data);
}

export async function createGarment(input: GarmentInput): Promise<Garment> {
  const response = await apiClient.request<Envelope<GarmentResponse>>('/garments', { method: 'POST', body: input });
  return toGarment(response.data);
}

export async function updateGarment(id: string, patch: Partial<GarmentInput> & { status?: GarmentStatus }): Promise<Garment> {
  const response = await apiClient.request<Envelope<GarmentResponse>>(`/garments/${id}`, { method: 'PATCH', body: patch });
  return toGarment(response.data);
}

export const archiveGarment = (id: string, archived: boolean) =>
  updateGarment(id, { status: archived ? 'archived' : 'active' });

export const deleteGarment = (id: string) => apiClient.request<void>(`/garments/${id}`, { method: 'DELETE' });

/** Photos are intentionally fetched from their dedicated endpoint, never inferred from garment DTOs. */
export async function listGarmentPhotos(garmentId: string): Promise<GarmentPhoto[]> {
  const response = await apiClient.request<Envelope<GarmentPhoto[]>>(`/garments/${garmentId}/photos`);
  return response.data;
}

export const deleteGarmentPhoto = (garmentId: string, photoId: string) =>
  apiClient.request<void>(`/garments/${garmentId}/photos/${photoId}`, { method: 'DELETE' });

export async function listFavoriteGarmentIds(): Promise<string[]> {
  const favorites = await listAllPages<Pick<FavoriteGarmentProjection, 'id'>>('/favorites', { target: 'garment' });
  return favorites.map((favorite) => favorite.id);
}

export async function addGarmentFavorite(id: string): Promise<Favorite> {
  const response = await apiClient.request<Envelope<Favorite>>(`/favorites/garment/${id}`, { method: 'PUT' });
  return response.data;
}

export const removeGarmentFavorite = (id: string) =>
  apiClient.request<void>(`/favorites/garment/${id}`, { method: 'DELETE' });

export async function listFavoriteGarments(): Promise<Garment[]> {
  const ids = await listFavoriteGarmentIds();
  return Promise.all(ids.map(getGarment));
}
