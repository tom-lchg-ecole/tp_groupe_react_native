import { ApiError, apiClient } from './client';
import type { Favorite, Outfit, OutfitVisibility, Page } from './types';

type ApiResponse<T> = { data: T };

export interface OutfitInput {
  name: string;
  occasion: string | null;
  visibility: OutfitVisibility;
  garmentIds: string[];
}

function withQuery(path: string, params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, String(value));
  }
  const serialized = search.toString();
  return serialized ? `${path}${path.includes('?') ? '&' : '?'}${serialized}` : path;
}

async function listAll(path: string): Promise<Outfit[]> {
  const items: Outfit[] = [];
  let cursor: string | null = null;
  do {
    const page: Page<Outfit> = await apiClient.request<Page<Outfit>>(withQuery(path, { cursor: cursor ?? undefined, limit: 100 }));
    items.push(...page.data);
    cursor = page.meta.nextCursor;
  } while (cursor);
  return items;
}

/** Private outfit endpoints use the authenticated API client. */
export function listOutfits(): Promise<Outfit[]> {
  return listAll('/outfits');
}

export async function getOutfit(id: string): Promise<Outfit | null> {
  try {
    return (await apiClient.request<ApiResponse<Outfit>>(`/outfits/${id}`)).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** Public sharing intentionally sends neither bearer credentials nor refreshes a session. */
export async function getSharedOutfit(shareId: string): Promise<Outfit | null> {
  try {
    return (await apiClient.request<ApiResponse<Outfit>>(`/shared/${shareId}`, {
      auth: 'none',
      skipAuthRefresh: true,
    })).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function createOutfit(input: OutfitInput): Promise<Outfit> {
  return (await apiClient.request<ApiResponse<Outfit>>('/outfits', { method: 'POST', body: input })).data;
}

export async function updateOutfit(id: string, patch: Partial<OutfitInput>): Promise<Outfit> {
  return (await apiClient.request<ApiResponse<Outfit>>(`/outfits/${id}`, { method: 'PATCH', body: patch })).data;
}

export function deleteOutfit(id: string): Promise<void> {
  return apiClient.request<void>(`/outfits/${id}`, { method: 'DELETE' });
}

export async function shareOutfit(id: string): Promise<Outfit> {
  return (await apiClient.request<ApiResponse<Outfit>>(`/outfits/${id}/share`, { method: 'POST', body: {} })).data;
}

export async function unshareOutfit(id: string): Promise<Outfit> {
  return (await apiClient.request<ApiResponse<Outfit>>(`/outfits/${id}/share`, { method: 'DELETE' })).data;
}

export async function rotateShareLink(id: string): Promise<Outfit> {
  return (await apiClient.request<ApiResponse<Outfit>>(`/outfits/${id}/share/rotate`, { method: 'POST', body: {} })).data;
}

export function listFavoriteOutfits(): Promise<Outfit[]> {
  return listAll('/favorites?target=outfit');
}

export async function setOutfitFavorite(id: string, isFavorite: boolean): Promise<Favorite | void> {
  if (isFavorite) {
    return (await apiClient.request<ApiResponse<Favorite>>(`/favorites/outfit/${id}`, { method: 'PUT', body: {} })).data;
  }
  return apiClient.request<void>(`/favorites/outfit/${id}`, { method: 'DELETE' });
}
