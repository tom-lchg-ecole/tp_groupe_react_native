import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, ScrollView, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { FavoriteHeartButton } from '@/components/ui/favorite-heart-button';
import { GarmentCard } from '@/components/ui/garment-card';
import { MinimalInput } from '@/components/ui/minimal-input';
import { Screen } from '@/components/ui/screen';
import { TopAppBar } from '@/components/ui/top-app-bar';
import { useToast } from '@/components/ui/toast';
import { colors } from '@/constants/theme';
import {
  useDeleteOutfit,
  useOutfit,
  useRotateShareLink,
  useShareOutfit,
  useToggleOutfitFavorite,
  useUnshareOutfit,
  useUpdateOutfit,
} from '@/features/outfits/hooks';
import type { Garment } from '@/lib/api/types';

export default function OutfitDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: outfit, isLoading } = useOutfit(id);
  const updateOutfit = useUpdateOutfit();
  const deleteOutfit = useDeleteOutfit();
  const shareOutfit = useShareOutfit();
  const unshareOutfit = useUnshareOutfit();
  const rotateShareLink = useRotateShareLink();
  const toggleFavorite = useToggleOutfitFavorite();
  const { showToast } = useToast();

  const [editMode, setEditMode] = useState(false);
  const [name, setName] = useState('');
  const [occasion, setOccasion] = useState('');

  if (isLoading || !outfit) {
    return (
      <Screen>
        <TopAppBar leading="back" onLeadingPress={() => router.back()} />
        <ActivityIndicator className="mt-12" color={colors.primary} />
      </Screen>
    );
  }

  const garments = outfit.items
    .map((item) => item.garment)
    .filter((garment): garment is NonNullable<typeof garment> => Boolean(garment));
  const cover = garments[0]?.photos[0]?.url ?? null;
  const shareUrl = outfit.shareId ? `epure://partage/${outfit.shareId}` : null;

  function startEdit() {
    setName(outfit!.name);
    setOccasion(outfit!.occasion ?? '');
    setEditMode(true);
  }

  async function handleSave() {
    await updateOutfit.mutateAsync({ id: outfit!.id, patch: { name: name.trim(), occasion: occasion.trim() || null } });
    showToast('Tenue mise à jour');
    setEditMode(false);
  }

  function handleDelete() {
    Alert.alert('Supprimer cette tenue', 'Cette action est définitive.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await deleteOutfit.mutateAsync(outfit!.id);
          router.back();
        },
      },
    ]);
  }

  async function handleCopyLink() {
    if (!shareUrl) return;
    await Clipboard.setStringAsync(shareUrl);
    showToast('Lien copié');
  }

  return (
    <Screen>
      <TopAppBar
        leading="back"
        onLeadingPress={() => router.back()}
        trailing={editMode ? undefined : 'edit'}
        onTrailingPress={startEdit}
      />
      <ScrollView contentContainerClassName="pb-24">
        <View className="relative aspect-[3/4] w-full bg-surface-container">
          {cover ? <Image source={{ uri: cover }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : null}
          <View className="absolute right-4 top-4">
            <FavoriteHeartButton
              active={Boolean(outfit.isFavorite)}
              onToggle={() => toggleFavorite.mutate({ id: outfit.id, isFavorite: Boolean(outfit.isFavorite) })}
            />
          </View>
        </View>

        <View className="px-container-margin py-8">
          {editMode ? (
            <View className="gap-8">
              <MinimalInput label="Nom de la tenue" value={name} onChangeText={setName} />
              <MinimalInput label="Occasion" value={occasion} onChangeText={setOccasion} />
              <View className="flex-row gap-3">
                <Button label="Annuler" variant="secondary" onPress={() => setEditMode(false)} className="flex-1 py-4" />
                <Button label="Enregistrer" loading={updateOutfit.isPending} onPress={handleSave} className="flex-1 py-4" />
              </View>
            </View>
          ) : (
            <>
              <AppText variant="label-caps" className="mb-1">
                {outfit.occasion ?? 'Occasion libre'}
              </AppText>
              <AppText variant="headline-md">{outfit.name}</AppText>
            </>
          )}

          <View className="mt-8">
            <AppText variant="label-caps" className="mb-4">
              Articles portés
            </AppText>
            <FlatList
              horizontal
              data={garments}
              keyExtractor={(item) => item.id}
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-4"
              renderItem={({ item }) => (
                <GarmentCard garment={item as Garment} className="w-32" onPress={() => router.push(`/(app)/garde-robe/${item.id}`)} />
              )}
            />
          </View>

          <View className="mt-10 border-t border-border-fine pt-6">
            <AppText variant="label-caps" className="mb-4">
              Partage
            </AppText>
            {outfit.visibility === 'published' ? (
              <View className="gap-4">
                <AppText variant="body-md" className="text-secondary">
                  {shareUrl}
                </AppText>
                <View className="flex-row gap-3">
                  <Button label="Copier le lien" variant="secondary" onPress={handleCopyLink} className="flex-1 py-3" />
                  <Button
                    label="Régénérer"
                    variant="secondary"
                    onPress={() => rotateShareLink.mutate(outfit.id)}
                    className="flex-1 py-3"
                  />
                </View>
                <Button
                  label="Dépublier"
                  variant="destructive"
                  onPress={() => unshareOutfit.mutate(outfit.id)}
                  className="py-3"
                />
              </View>
            ) : (
              <Button
                label="Publier et partager"
                onPress={() => shareOutfit.mutate(outfit.id)}
                className="py-4"
              />
            )}
          </View>

          <Button label="Supprimer la tenue" variant="destructive" onPress={handleDelete} className="mt-10 py-4" />
        </View>
      </ScrollView>
    </Screen>
  );
}
