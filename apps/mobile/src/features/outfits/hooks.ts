import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as outfitsApi from '@/lib/api/outfits';
import type { OutfitInput } from '@/lib/api/outfits';

const OUTFITS_KEY = ['outfits'] as const;
const FAVORITE_OUTFITS_KEY = ['outfits', 'favorites'] as const;
const SHARED_OUTFITS_KEY = ['shared-outfit'] as const;

export function useOutfits() {
  return useQuery({ queryKey: OUTFITS_KEY, queryFn: () => outfitsApi.listOutfits() });
}

export function useOutfit(id: string) {
  return useQuery({ queryKey: [...OUTFITS_KEY, id], queryFn: () => outfitsApi.getOutfit(id) });
}

export function useSharedOutfit(shareId: string) {
  return useQuery({
    queryKey: [...SHARED_OUTFITS_KEY, shareId],
    queryFn: () => outfitsApi.getSharedOutfit(shareId),
  });
}

export function useFavoriteOutfits() {
  return useQuery({ queryKey: FAVORITE_OUTFITS_KEY, queryFn: () => outfitsApi.listFavoriteOutfits() });
}

function useInvalidateOutfits() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: OUTFITS_KEY });
    queryClient.invalidateQueries({ queryKey: FAVORITE_OUTFITS_KEY });
    queryClient.invalidateQueries({ queryKey: SHARED_OUTFITS_KEY });
  };
}

export function useCreateOutfit() {
  const invalidate = useInvalidateOutfits();
  return useMutation({ mutationFn: (input: OutfitInput) => outfitsApi.createOutfit(input), onSuccess: invalidate });
}

export function useUpdateOutfit() {
  const invalidate = useInvalidateOutfits();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<OutfitInput> }) => outfitsApi.updateOutfit(id, patch),
    onSuccess: invalidate,
  });
}

export function useDeleteOutfit() {
  const invalidate = useInvalidateOutfits();
  return useMutation({ mutationFn: (id: string) => outfitsApi.deleteOutfit(id), onSuccess: invalidate });
}

export function useShareOutfit() {
  const invalidate = useInvalidateOutfits();
  return useMutation({ mutationFn: (id: string) => outfitsApi.shareOutfit(id), onSuccess: invalidate });
}

export function useUnshareOutfit() {
  const invalidate = useInvalidateOutfits();
  return useMutation({ mutationFn: (id: string) => outfitsApi.unshareOutfit(id), onSuccess: invalidate });
}

export function useRotateShareLink() {
  const invalidate = useInvalidateOutfits();
  return useMutation({ mutationFn: (id: string) => outfitsApi.rotateShareLink(id), onSuccess: invalidate });
}

export function useToggleOutfitFavorite() {
  const invalidate = useInvalidateOutfits();
  return useMutation({
    mutationFn: ({ id, isFavorite }: { id: string; isFavorite: boolean }) => outfitsApi.setOutfitFavorite(id, !isFavorite),
    onSuccess: invalidate,
  });
}
