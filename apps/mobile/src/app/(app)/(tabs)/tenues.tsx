import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { EmptyState } from '@/components/ui/empty-state';
import { FavoriteHeartButton } from '@/components/ui/favorite-heart-button';
import { Screen } from '@/components/ui/screen';
import { TopAppBar } from '@/components/ui/top-app-bar';
import { colors } from '@/constants/theme';
import { useOutfits, useToggleOutfitFavorite } from '@/features/outfits/hooks';
import type { Outfit } from '@/lib/api/types';

function coverPhoto(outfit: Outfit) {
  for (const item of outfit.items) {
    const photo = item.garment?.photos[0]?.url;
    if (photo) return photo;
  }
  return null;
}

export default function TenuesScreen() {
  const { data: outfits = [], isLoading } = useOutfits();
  const toggleFavorite = useToggleOutfitFavorite();

  return (
    <Screen edges={[]}>
      <TopAppBar trailing="addCircle" onTrailingPress={() => router.push('/(app)/tenues/nouvelle')} />
      <FlatList
        contentContainerClassName="pb-32 pt-6"
        ListHeaderComponent={
          <View className="mb-6 px-container-margin">
            <AppText variant="display-lg" className="mb-2">
              Tenues
            </AppText>
            <AppText variant="body-md" className="max-w-xs text-secondary">
              Vos compositions, privées ou partagées via un lien.
            </AppText>
          </View>
        }
        data={outfits}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 24 }}
        ItemSeparatorComponent={() => <View className="h-10" />}
        renderItem={({ item }) => {
          const photo = coverPhoto(item);
          return (
            <Pressable onPress={() => router.push(`/(app)/tenues/${item.id}`)}>
              <View className="relative aspect-[4/5] w-full overflow-hidden bg-surface-container">
                {photo ? (
                  <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
                ) : null}
                <View className="absolute right-3 top-3">
                  <FavoriteHeartButton
                    active={Boolean(item.isFavorite)}
                    onToggle={() => toggleFavorite.mutate({ id: item.id, isFavorite: Boolean(item.isFavorite) })}
                  />
                </View>
              </View>
              <View className="mt-3 flex-row items-center justify-between">
                <View>
                  <AppText variant="label-caps" className="mb-1">
                    {item.occasion ?? 'Occasion libre'}
                  </AppText>
                  <AppText variant="headline-sm">{item.name}</AppText>
                </View>
                <AppText variant="label-caps" className={item.visibility === 'published' ? 'text-primary' : ''}>
                  {item.visibility === 'published' ? 'Publiée' : 'Privée'}
                </AppText>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator className="mt-12" color={colors.primary} />
          ) : (
            <EmptyState
              icon="grid"
              title="Aucune tenue"
              description="Composez votre première tenue à partir des vêtements de votre garde-robe."
              actionLabel="Composer une tenue"
              onAction={() => router.push('/(app)/tenues/nouvelle')}
            />
          )
        }
      />
    </Screen>
  );
}
