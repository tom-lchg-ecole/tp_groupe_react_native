import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { MinimalInput } from '@/components/ui/minimal-input';
import { PillToggleGroup } from '@/components/ui/pill-toggle-group';
import { PhotoPicker } from '@/components/ui/photo-picker';
import { Screen } from '@/components/ui/screen';
import { SwitchToggle } from '@/components/ui/switch-toggle';
import { TopAppBar } from '@/components/ui/top-app-bar';
import { useToast } from '@/components/ui/toast';
import { colors } from '@/constants/theme';
import {
  useArchiveGarment,
  useDeleteGarment,
  useDeleteGarmentPhoto,
  useGarment,
  useUploadGarmentPhoto,
  useUpdateGarment,
} from '@/features/garments/hooks';
import { ApiError } from '@/lib/api/client';

const SEASON_LABELS: Record<string, string> = {
  spring: 'Printemps',
  summer: 'Été',
  autumn: 'Automne',
  winter: 'Hiver',
  all: 'Toutes saisons',
};

export default function GarmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: garment, isLoading } = useGarment(id);
  const updateGarment = useUpdateGarment();
  const archiveGarment = useArchiveGarment();
  const deleteGarment = useDeleteGarment();
  const uploadGarmentPhoto = useUploadGarmentPhoto();
  const deleteGarmentPhoto = useDeleteGarmentPhoto();
  const { showToast } = useToast();

  const [editMode, setEditMode] = useState(false);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [description, setDescription] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  useEffect(() => {
    if (garment) {
      setName(garment.name);
      setBrand(garment.brand ?? '');
      setSize(garment.size ?? '');
      setColor(garment.color ?? '');
      setDescription(garment.description ?? '');
      setPhotoUri(garment.photos[0]?.url ?? null);
    }
  }, [garment]);

  if (isLoading || !garment) {
    return (
      <Screen>
        <TopAppBar leading="back" onLeadingPress={() => router.back()} />
        <ActivityIndicator className="mt-12" color={colors.primary} />
      </Screen>
    );
  }

  async function handleSave() {
    const garmentId = garment!.id;
    const existingPhoto = garment!.photos[0];
    await updateGarment.mutateAsync({
      id: garmentId,
      patch: {
        name: name.trim(),
        brand: brand.trim() || null,
        size: size.trim() || null,
        color: color.trim() || null,
        description: description.trim() || null,
      },
    });
    if (photoUri && photoUri !== existingPhoto?.url) {
      try {
        await uploadGarmentPhoto.mutateAsync({ garmentId, uri: photoUri });
        if (existingPhoto) {
          await deleteGarmentPhoto.mutateAsync({ garmentId, photoId: existingPhoto.id });
        }
      } catch {
        showToast('Vêtement mis à jour, mais la photo n’a pas pu être envoyée.');
        setEditMode(false);
        return;
      }
    }
    showToast('Vêtement mis à jour');
    setEditMode(false);
  }

  function handleArchiveToggle(nextArchived: boolean) {
    archiveGarment.mutate({ id: garment!.id, archived: nextArchived });
  }

  function handleDelete() {
    Alert.alert(
      'Supprimer ce vêtement',
      'Cette action est définitive. Préférez l’archivage si vous souhaitez le retrouver plus tard.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteGarment.mutateAsync(garment!.id);
              router.back();
            } catch (error) {
              if (error instanceof ApiError && error.code === 'GARMENT_REFERENCED_BY_OUTFIT') {
                Alert.alert(
                  'Ce vêtement est utilisé dans une tenue',
                  'Il ne peut pas être supprimé définitivement, mais vous pouvez l’archiver.',
                  [
                    { text: 'Annuler', style: 'cancel' },
                    {
                      text: 'Archiver',
                      onPress: async () => {
                        try {
                          await archiveGarment.mutateAsync({ id: garment!.id, archived: true });
                          showToast('Vêtement archivé');
                          router.back();
                        } catch {
                          showToast('Le vêtement n’a pas pu être archivé.');
                        }
                      },
                    },
                  ],
                );
                return;
              }
              showToast('Le vêtement n’a pas pu être supprimé.');
            }
          },
        },
      ],
    );
  }

  return (
    <Screen>
      <TopAppBar
        leading="back"
        onLeadingPress={() => router.back()}
        trailing={editMode ? undefined : 'edit'}
        onTrailingPress={() => setEditMode(true)}
      />
      <ScrollView contentContainerClassName="pb-24">
        {editMode ? (
          <View className="px-container-margin pt-8">
            <View className="mb-8">
              <PhotoPicker uri={photoUri} onChange={setPhotoUri} />
            </View>
            <View className="gap-8">
              <MinimalInput label="Nom" value={name} onChangeText={setName} />
              <MinimalInput label="Marque" value={brand} onChangeText={setBrand} />
              <View className="flex-row gap-8">
                <MinimalInput label="Taille" value={size} onChangeText={setSize} className="flex-1" />
                <MinimalInput label="Couleur" value={color} onChangeText={setColor} className="flex-1" />
              </View>
              <MinimalInput label="Description" value={description} onChangeText={setDescription} multiline />
            </View>
            <View className="mt-10 flex-row gap-3">
              <Button label="Annuler" variant="secondary" onPress={() => setEditMode(false)} className="flex-1 py-4" />
              <Button label="Enregistrer" loading={updateGarment.isPending} onPress={handleSave} className="flex-1 py-4" />
            </View>
          </View>
        ) : (
          <>
            <View className="aspect-[3/4] w-full bg-surface-container">
              {garment.photos[0] ? (
                <Image source={{ uri: garment.photos[0].url }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
              ) : null}
            </View>
            <View className="px-container-margin py-8">
              <AppText variant="label-caps" className="mb-1">
                {garment.brand ?? 'Marque non renseignée'}
              </AppText>
              <AppText variant="headline-md" className="mb-6">
                {garment.name}
              </AppText>

              <View className="flex-row flex-wrap gap-x-8 gap-y-4 border-y border-border-fine py-4">
                <View>
                  <AppText variant="label-caps" className="text-[9px]">Taille</AppText>
                  <AppText variant="body-md">{garment.size ?? '—'}</AppText>
                </View>
                <View>
                  <AppText variant="label-caps" className="text-[9px]">Couleur</AppText>
                  <AppText variant="body-md">{garment.color ?? '—'}</AppText>
                </View>
                <View>
                  <AppText variant="label-caps" className="text-[9px]">Saison</AppText>
                  <AppText variant="body-md">{SEASON_LABELS[garment.season]}</AppText>
                </View>
                <View>
                  <AppText variant="label-caps" className="text-[9px]">Matières</AppText>
                  <AppText variant="body-md">{garment.materials ?? '—'}</AppText>
                </View>
              </View>

              {garment.description ? (
                <AppText variant="body-md" className="mt-6 text-secondary">
                  {garment.description}
                </AppText>
              ) : null}

              <View className="mt-10 flex-row items-center justify-between border-t border-border-fine pt-4">
                <AppText variant="headline-sm">Archivé</AppText>
                <SwitchToggle
                  value={garment.status === 'archived'}
                  onValueChange={handleArchiveToggle}
                />
              </View>

              <View className="mt-4 flex-row items-center justify-between">
                <AppText variant="headline-sm">Disponible</AppText>
                <PillToggleGroup
                  options={[
                    { label: 'Oui', value: 'yes' },
                    { label: 'Non', value: 'no' },
                  ]}
                  value={garment.available ? 'yes' : 'no'}
                  onChange={(v) => updateGarment.mutate({ id: garment.id, patch: { available: v === 'yes' } })}
                />
              </View>

              <Button
                label="Supprimer définitivement"
                variant="destructive"
                onPress={handleDelete}
                className="mt-10 py-4"
              />
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
