import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, FlatList, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { EmptyState } from '@/components/ui/empty-state';
import { GarmentCard } from '@/components/ui/garment-card';
import { Screen } from '@/components/ui/screen';
import { TopAppBar } from '@/components/ui/top-app-bar';
import { colors } from '@/constants/theme';
import { useSharedOutfit } from '@/features/outfits/hooks';
import type { Garment } from '@/lib/api/types';

/**
 * Vue publique GET /shared/:shareId — lecture seule, sans coquille de navigation connectée
 * (pas de tab bar, pas d'actions propriétaire), accessible même si l'utilisateur n'est pas
 * authentifié.
 */
export default function SharedOutfitScreen() {
  const { shareId } = useLocalSearchParams<{ shareId: string }>();
  const { data: outfit, isLoading } = useSharedOutfit(shareId);

  if (isLoading) {
    return (
      <Screen>
        <TopAppBar leading="close" onLeadingPress={() => router.back()} />
        <ActivityIndicator className="mt-12" color={colors.primary} />
      </Screen>
    );
  }

  if (!outfit) {
    return (
      <Screen>
        <TopAppBar leading="close" onLeadingPress={() => router.back()} />
        <EmptyState
          icon="grid"
          title="Lien introuvable"
          description="Ce lien de partage a peut-être été révoqué ou régénéré par son propriétaire."
        />
      </Screen>
    );
  }

  const garments = outfit.items
    .map((item) => item.garment)
    .filter((garment): garment is NonNullable<typeof garment> => Boolean(garment));
  const cover = garments[0]?.photos[0]?.url ?? null;

  return (
    <Screen>
      <TopAppBar leading="close" onLeadingPress={() => router.back()} />
      <View className="aspect-[3/4] w-full bg-surface-container">
        {cover ? <Image source={{ uri: cover }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : null}
      </View>
      <View className="px-container-margin py-8">
        <AppText variant="label-caps" className="mb-1">
          {outfit.occasion ?? 'Occasion libre'}
        </AppText>
        <AppText variant="headline-md" className="mb-6">
          {outfit.name}
        </AppText>
        <AppText variant="label-caps" className="mb-4">
          Articles portés
        </AppText>
        <FlatList
          horizontal
          data={garments}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-4"
          renderItem={({ item }) => <GarmentCard garment={item as Garment} className="w-32" />}
        />
      </View>
    </Screen>
  );
}
