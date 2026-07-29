import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Linking, Platform, ScrollView, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/icon';
import { PillToggleGroup } from '@/components/ui/pill-toggle-group';
import { Screen } from '@/components/ui/screen';
import { TopAppBar } from '@/components/ui/top-app-bar';
import { useToast } from '@/components/ui/toast';
import { colors } from '@/constants/theme';
import { useCreateOutfit } from '@/features/outfits/hooks';
import { useDeviceLocation, useRecommendation } from '@/features/recommendations/use-recommendation';
import type { RecommendedGarment, RecommendationOccasion } from '@/lib/api/recommendations';

const OCCASION_OPTIONS = [
  { label: 'Toutes', value: 'other' },
  { label: 'Quotidien', value: 'casual' },
  { label: 'Tailleur', value: 'work' },
  { label: 'Soirée', value: 'formal' },
] satisfies { label: string; value: RecommendationOccasion }[];

const CATEGORY_LABELS: Record<RecommendedGarment['category'], string> = {
  top: 'Haut',
  bottom: 'Bas',
  dress: 'Robe',
  outerwear: 'Manteau',
  shoes: 'Chaussures',
  accessory: 'Accessoire',
};

function RecommendationGarmentCard({ garment }: { garment: RecommendedGarment }) {
  return (
    <View className="w-[47%]">
      <View className="mb-3 aspect-[3/4] w-full items-center justify-center bg-surface-container">
        <Icon name="wardrobe" color={colors.outline} size={28} />
      </View>
      <AppText variant="label-caps" className="mb-1 tracking-widest">
        {CATEGORY_LABELS[garment.category]}
      </AppText>
      <AppText variant="headline-sm" className="text-[16px] leading-tight">
        Pièce recommandée
      </AppText>
    </View>
  );
}

export default function SuggestionScreen() {
  const location = useDeviceLocation();
  const [occasion, setOccasion] = useState<RecommendationOccasion>('other');
  const [attempt, setAttempt] = useState(0);
  const { data, error, isError, isLoading, refetch } = useRecommendation(location, occasion, attempt);
  const createOutfit = useCreateOutfit();
  const { showToast } = useToast();

  async function handleValidate() {
    if (!data) return;
    const outfit = await createOutfit.mutateAsync({
      name: `Suggestion du ${new Date().toLocaleDateString('fr-FR')}`,
      occasion: occasion === 'other' ? null : occasion,
      visibility: 'private',
      garmentIds: data.recommendation.garmentIds,
    });
    showToast('Tenue enregistrée');
    router.replace(`/(app)/tenues/${outfit.id}`);
  }

  function handleLocationSettings() {
    if (Platform.OS === 'web') {
      window.location.reload();
      return;
    }
    void Linking.openSettings();
  }

  return (
    <Screen>
      <TopAppBar leading="back" onLeadingPress={() => router.back()} />
      <ScrollView contentContainerClassName="pb-16">
        <View className="px-container-margin pt-8">
          <AppText variant="label-caps" className="mb-1">
            Curation quotidienne
          </AppText>
          <AppText variant="headline-md" className="mb-6">
            Suggestion du jour
          </AppText>
          <PillToggleGroup options={OCCASION_OPTIONS} value={occasion} onChange={setOccasion} />
        </View>

        {location.status === 'loading' || (isLoading && location.status === 'ready') ? (
          <ActivityIndicator className="mt-16" color={colors.primary} />
        ) : location.status === 'denied' ? (
          <View className="items-center px-container-margin pt-16">
            <AppText variant="body-md" className="mb-4 text-center text-secondary">
              {Platform.OS === 'web'
                ? 'La localisation est nécessaire pour suggérer une tenue adaptée à la météo. Autorisez-la dans les paramètres de votre navigateur, puis rechargez la page.'
                : 'La localisation est nécessaire pour suggérer une tenue adaptée à la météo. Activez-la dans les réglages de votre appareil pour continuer.'}
            </AppText>
            <Button
              label={Platform.OS === 'web' ? 'Recharger la page' : 'Ouvrir les réglages'}
              variant="secondary"
              onPress={handleLocationSettings}
              className="py-3"
            />
          </View>
        ) : isError ? (
          <View className="items-center px-container-margin pt-16">
            <AppText variant="body-md" className="mb-4 text-center text-secondary">
              {error instanceof Error ? error.message : 'La suggestion est indisponible pour le moment.'}
            </AppText>
            <Button label="Réessayer" variant="secondary" onPress={() => void refetch()} className="py-3" />
          </View>
        ) : data ? (
          <>
            <View className="mt-6 flex-row items-center justify-between px-container-margin">
              <View />
              <View className="flex-row items-center gap-3 rounded-lg border border-border-fine bg-white/50 px-4 py-2">
                <AppText variant="body-md" className="font-bold">
                  {data.weather.temperatureC}°C
                </AppText>
                <AppText variant="label-caps" className="text-[12px]">
                  {data.weather.city}
                </AppText>
              </View>
            </View>

            <View className="mt-4 px-container-margin">
              <View className="aspect-[3/4] w-full items-center justify-center bg-surface-container">
                <Icon name="wardrobe" color={colors.outline} size={48} />
              </View>
              <View className="mt-4 border-l border-primary-container bg-white/40 p-4">
                {data.recommendation.fallback ? (
                  <AppText variant="label-caps" className="mb-2 text-primary">
                    Suggestion automatique — dressing incomplet
                  </AppText>
                ) : null}
                {data.recommendation.reasons.map((reason, index) => (
                  <AppText key={index} variant="body-md" className="text-secondary">
                    {reason}
                  </AppText>
                ))}
              </View>
            </View>

            <View className="mt-10 px-container-margin">
              <View className="mb-6 flex-row items-center justify-between">
                <AppText variant="label-caps">Composition du look</AppText>
                <AppText variant="body-md" className="text-secondary">
                  {data.garments.length} article(s)
                </AppText>
              </View>
              <View className="flex-row flex-wrap gap-x-3 gap-y-6">
                {data.garments.map((garment) => (
                  <RecommendationGarmentCard key={garment.id} garment={garment} />
                ))}
              </View>
            </View>

            <View className="mt-10 px-container-margin">
              <Button
                label="Valider cette tenue"
                loading={createOutfit.isPending}
                disabled={data.recommendation.garmentIds.length === 0}
                onPress={handleValidate}
                className="py-5"
              />
              <Button
                label="Explorer d'autres options"
                variant="secondary"
                onPress={() => setAttempt((a) => a + 1)}
                className="mt-4 py-5"
              />
            </View>
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
