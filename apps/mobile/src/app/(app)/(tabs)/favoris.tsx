import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { EmptyState } from '@/components/ui/empty-state';
import { GarmentCard } from '@/components/ui/garment-card';
import { Screen } from '@/components/ui/screen';
import { TopAppBar } from '@/components/ui/top-app-bar';
import { colors } from '@/constants/theme';
import { useFavoriteGarments, useToggleGarmentFavorite } from '@/features/garments/hooks';
import { useFavoriteOutfits } from '@/features/outfits/hooks';

type Tab = 'garments' | 'outfits';

export default function FavorisScreen() {
  const [tab, setTab] = useState<Tab>('garments');
  const { data: favoriteGarments = [], isLoading: loadingGarments } = useFavoriteGarments();
  const { data: favoriteOutfits = [], isLoading: loadingOutfits } = useFavoriteOutfits();
  const toggleGarmentFavorite = useToggleGarmentFavorite();

  return (
    <Screen edges={[]}>
      <TopAppBar />
      <View className="items-center px-container-margin pb-8 pt-8">
        <AppText variant="label-caps" className="mb-2 tracking-[0.2em]">
          Collection sélectionnée
        </AppText>
        <AppText variant="headline-md">Vos favoris</AppText>
      </View>

      <View className="flex-row justify-center gap-12 border-b border-border-fine px-container-margin pb-4">
        <Pressable onPress={() => setTab('garments')}>
          <AppText variant="label-caps" className={tab === 'garments' ? 'text-primary' : ''}>
            Vêtements favoris
          </AppText>
        </Pressable>
        <Pressable onPress={() => setTab('outfits')}>
          <AppText variant="label-caps" className={tab === 'outfits' ? 'text-primary' : ''}>
            Tenues favorites
          </AppText>
        </Pressable>
      </View>

      {tab === 'garments' ? (
        <FlatList
          key="garments-grid"
          contentContainerClassName="pb-32 pt-8"
          data={favoriteGarments}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={{ paddingHorizontal: 24, columnGap: 12 }}
          renderItem={({ item, index }) => (
            <GarmentCard
              garment={item}
              className={`flex-1 ${index % 2 === 1 ? 'pt-8' : ''}`}
              onPress={() => router.push(`/(app)/garde-robe/${item.id}`)}
              favoriteActive
              onToggleFavorite={() => toggleGarmentFavorite.mutate(item.id)}
            />
          )}
          ListEmptyComponent={
            loadingGarments ? (
              <ActivityIndicator className="mt-12" color={colors.primary} />
            ) : (
              <EmptyState
                icon="favorite"
                title="Aucun vêtement favori"
                description="Ajoutez des vêtements à vos favoris depuis la garde-robe."
              />
            )
          }
        />
      ) : (
        <FlatList
          key="outfits-list"
          contentContainerClassName="gap-10 px-container-margin pb-32 pt-8"
          data={favoriteOutfits}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const photoUrl = item.items.find((outfitItem) => outfitItem.garment?.photos[0])?.garment?.photos[0]?.url;

            return (
              <Pressable onPress={() => router.push(`/(app)/tenues/${item.id}`)}>
                <View className="aspect-[4/5] w-full overflow-hidden bg-surface-container">
                  {photoUrl ? (
                    <Image
                      source={{ uri: photoUrl }}
                      style={{ width: '100%', height: '100%' }}
                      contentFit="cover"
                    />
                  ) : null}
                </View>
                <AppText variant="headline-sm" className="mt-3">
                  {item.name}
                </AppText>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            loadingOutfits ? (
              <ActivityIndicator className="mt-12" color={colors.primary} />
            ) : (
              <EmptyState
                icon="grid"
                title="Aucune tenue enregistrée"
                description="Commencez à explorer pour créer votre propre lookbook personnalisé."
              />
            )
          }
        />
      )}
    </Screen>
  );
}
