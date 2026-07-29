import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';

import * as garmentUploadApi from '@/lib/api/garment-upload';
import * as garmentsApi from '@/lib/api/garments';
import type { GarmentFilters, GarmentInput } from '@/lib/api/garments';

const GARMENTS_KEY = ['garments'] as const;
const FAVORITE_GARMENTS_KEY = ['favorites', 'garment'] as const;
const garmentPhotosKey = (id: string) => [...GARMENTS_KEY, id, 'photos'] as const;

export function useGarments(filters: GarmentFilters) {
  const garmentsQuery = useQuery({
    queryKey: [...GARMENTS_KEY, filters],
    queryFn: () => garmentsApi.listGarments(filters),
  });
  const photoQueries = useQueries({
    queries: (garmentsQuery.data ?? []).map((garment) => ({
      queryKey: garmentPhotosKey(garment.id),
      queryFn: () => garmentsApi.listGarmentPhotos(garment.id),
    })),
  });

  return {
    ...garmentsQuery,
    data: garmentsQuery.data?.map((garment, index) => ({ ...garment, photos: photoQueries[index]?.data ?? [] })),
    isLoading: garmentsQuery.isLoading || (garmentsQuery.data !== undefined && photoQueries.some((query) => query.isLoading)),
  };
}

export function useGarment(id: string) {
  const garmentQuery = useQuery({
    queryKey: [...GARMENTS_KEY, id],
    queryFn: () => garmentsApi.getGarment(id),
    enabled: Boolean(id),
  });
  const photosQuery = useQuery({
    queryKey: garmentPhotosKey(id),
    queryFn: () => garmentsApi.listGarmentPhotos(id),
    enabled: Boolean(id),
  });

  return {
    ...garmentQuery,
    data: garmentQuery.data ? { ...garmentQuery.data, photos: photosQuery.data ?? [] } : undefined,
    isLoading: garmentQuery.isLoading || photosQuery.isLoading,
  };
}

export function useFavoriteGarmentIds() {
  return useQuery({
    queryKey: FAVORITE_GARMENTS_KEY,
    queryFn: garmentsApi.listFavoriteGarmentIds,
  });
}

export function useFavoriteGarments() {
  const favoriteIdsQuery = useFavoriteGarmentIds();
  const garmentQueries = useQueries({
    queries: (favoriteIdsQuery.data ?? []).map((id) => ({
      queryKey: [...GARMENTS_KEY, id],
      queryFn: async () => ({
        ...(await garmentsApi.getGarment(id)),
        photos: await garmentsApi.listGarmentPhotos(id),
      }),
    })),
  });

  return {
    ...favoriteIdsQuery,
    data: garmentQueries.flatMap((query) => query.data ? [query.data] : []),
    isLoading: favoriteIdsQuery.isLoading || (favoriteIdsQuery.data !== undefined && garmentQueries.some((query) => query.isLoading)),
  };
}

function useInvalidateGarments() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: GARMENTS_KEY });
    queryClient.invalidateQueries({ queryKey: FAVORITE_GARMENTS_KEY });
  };
}

export function useCreateGarment() {
  const invalidate = useInvalidateGarments();
  return useMutation({
    mutationFn: async ({ input, photoUri }: { input: GarmentInput; photoUri?: string }) => {
      const garment = await garmentsApi.createGarment(input);
      if (!photoUri) return { garment };
      try {
        await garmentUploadApi.uploadGarmentPhoto(garment.id, photoUri);
        return { garment };
      } catch (photoUploadError) {
        // The garment is deliberately retained: the user can add the photo later.
        return { garment, photoUploadError };
      }
    },
    onSuccess: invalidate,
  });
}

export function useUpdateGarment() {
  const invalidate = useInvalidateGarments();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<GarmentInput> & { status?: 'active' | 'archived' } }) =>
      garmentsApi.updateGarment(id, patch),
    onSuccess: invalidate,
  });
}

export function useArchiveGarment() {
  const invalidate = useInvalidateGarments();
  return useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) => garmentsApi.archiveGarment(id, archived),
    onSuccess: invalidate,
  });
}

export function useDeleteGarment() {
  const invalidate = useInvalidateGarments();
  return useMutation({
    mutationFn: garmentsApi.deleteGarment,
    onSuccess: invalidate,
  });
}

export function useUploadGarmentPhoto() {
  const invalidate = useInvalidateGarments();
  return useMutation({
    mutationFn: ({ garmentId, uri }: { garmentId: string; uri: string }) => garmentUploadApi.uploadGarmentPhoto(garmentId, uri),
    onSuccess: invalidate,
  });
}

export function useDeleteGarmentPhoto() {
  const invalidate = useInvalidateGarments();
  return useMutation({
    mutationFn: ({ garmentId, photoId }: { garmentId: string; photoId: string }) => garmentsApi.deleteGarmentPhoto(garmentId, photoId),
    onSuccess: invalidate,
  });
}

export function useToggleGarmentFavorite() {
  const invalidate = useInvalidateGarments();
  return useMutation({
    mutationFn: async (id: string) => {
      // Read the current favorite state from the server immediately before changing it.
      const favoriteIds = await garmentsApi.listFavoriteGarmentIds();
      if (favoriteIds.includes(id)) await garmentsApi.removeGarmentFavorite(id);
      else await garmentsApi.addGarmentFavorite(id);
    },
    onSuccess: invalidate,
  });
}
