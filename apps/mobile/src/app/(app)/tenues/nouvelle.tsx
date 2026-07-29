import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { GarmentCard } from '@/components/ui/garment-card';
import { MinimalInput } from '@/components/ui/minimal-input';
import { PillToggleGroup } from '@/components/ui/pill-toggle-group';
import { Screen } from '@/components/ui/screen';
import { TopAppBar } from '@/components/ui/top-app-bar';
import { useToast } from '@/components/ui/toast';
import { useGarments } from '@/features/garments/hooks';
import { useCreateOutfit } from '@/features/outfits/hooks';
import type { OutfitVisibility } from '@/lib/api/types';

/**
 * Composeur simplifié (tap-to-add) : le canvas drag-and-drop de la maquette cr_ation_de_tenue
 * reste un raffinement Tier 2 (voir docs/design/todo-frontend.md §6) — le backend n'attend
 * qu'une liste ordonnée de vêtements, pas une disposition visuelle libre.
 */
export default function NouvelleTenueScreen() {
  const { data: garments = [] } = useGarments({ status: 'active' });
  const createOutfit = useCreateOutfit();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [occasion, setOccasion] = useState('');
  const [visibility, setVisibility] = useState<OutfitVisibility>('private');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  function toggleGarment(id: string) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((g) => g !== id) : [...current, id],
    );
  }

  async function handleSubmit() {
    setError(null);
    if (!name.trim() || selectedIds.length === 0) {
      setError('Nom et au moins un vêtement sont requis.');
      return;
    }
    try {
      await createOutfit.mutateAsync({
        name: name.trim(),
        occasion: occasion.trim() || null,
        visibility,
        garmentIds: selectedIds,
      });
      showToast('Tenue composée');
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Composition refusée.');
    }
  }

  return (
    <Screen>
      <TopAppBar leading="close" onLeadingPress={() => router.back()} />
      <ScrollView contentContainerClassName="pb-16" keyboardShouldPersistTaps="handled">
        <View className="gap-8 px-container-margin pt-8">
          <MinimalInput label="Nom de la tenue" placeholder="ex. Matinée au Trocadéro" value={name} onChangeText={setName} />
          <MinimalInput label="Occasion" placeholder="ex. Quotidien, Soirée..." value={occasion} onChangeText={setOccasion} />
          <View>
            <AppText variant="label-caps" className="mb-2">
              Visibilité
            </AppText>
            <PillToggleGroup
              options={[
                { label: 'Privée', value: 'private' },
                { label: 'Publiée', value: 'published' },
              ]}
              value={visibility}
              onChange={setVisibility}
            />
          </View>
        </View>

        <View className="mt-10 flex-row items-center justify-between px-container-margin">
          <AppText variant="label-caps">Votre garde-robe</AppText>
          <AppText variant="label-caps" className="text-primary">
            {selectedIds.length} sélectionné(s)
          </AppText>
        </View>
        <FlatList
          horizontal
          data={garments}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-4 px-container-margin py-4"
          renderItem={({ item }) => (
            <GarmentCard
              garment={item}
              className="w-32"
              selected={selectedIds.includes(item.id)}
              onPress={() => toggleGarment(item.id)}
            />
          )}
        />

        {error ? (
          <AppText variant="body-md" className="mt-4 px-container-margin text-error">
            {error}
          </AppText>
        ) : null}

        <View className="px-container-margin">
          <Button
            label="Composer l'outfit"
            loading={createOutfit.isPending}
            onPress={handleSubmit}
            className="mt-8 py-5"
          />
        </View>
      </ScrollView>
    </Screen>
  );
}
