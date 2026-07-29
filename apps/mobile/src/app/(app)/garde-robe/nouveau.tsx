import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { MinimalInput } from '@/components/ui/minimal-input';
import { PillToggleGroup } from '@/components/ui/pill-toggle-group';
import { PhotoPicker } from '@/components/ui/photo-picker';
import { Screen } from '@/components/ui/screen';
import { SelectField } from '@/components/ui/select-field';
import { SwitchToggle } from '@/components/ui/switch-toggle';
import { TopAppBar } from '@/components/ui/top-app-bar';
import { useToast } from '@/components/ui/toast';
import { useCreateGarment } from '@/features/garments/hooks';
import type { GarmentCategory, Season } from '@/lib/api/types';

const CATEGORY_OPTIONS: { label: string; value: GarmentCategory }[] = [
  { label: 'Hauts & Chemises', value: 'top' },
  { label: 'Pantalons & Bas', value: 'bottom' },
  { label: 'Robes', value: 'dress' },
  { label: 'Manteaux & Vestes', value: 'outerwear' },
  { label: 'Souliers', value: 'shoes' },
  { label: 'Accessoires', value: 'accessory' },
];

const SEASON_OPTIONS: { label: string; value: Season }[] = [
  { label: 'Printemps', value: 'spring' },
  { label: 'Été', value: 'summer' },
  { label: 'Automne', value: 'autumn' },
  { label: 'Hiver', value: 'winter' },
  { label: 'Toutes saisons', value: 'all' },
];

const WARMTH_OPTIONS = [
  { label: '1', value: '1' },
  { label: '2', value: '2' },
  { label: '3', value: '3' },
  { label: '4', value: '4' },
  { label: '5', value: '5' },
];

export default function NouveauVetementScreen() {
  const { showToast } = useToast();
  const createGarment = useCreateGarment();

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<GarmentCategory | null>(null);
  const [brand, setBrand] = useState('');
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [materials, setMaterials] = useState('');
  const [style, setStyle] = useState('');
  const [season, setSeason] = useState<Season | null>(null);
  const [warmth, setWarmth] = useState<string | null>(null);
  const [waterproof, setWaterproof] = useState(false);
  const [available, setAvailable] = useState(true);
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    setError(null);
    if (!name.trim() || !category || !season) {
      setError('Nom, catégorie et saison sont obligatoires.');
      return;
    }
    try {
      const result = await createGarment.mutateAsync({
        input: {
          name: name.trim(),
          category,
          brand: brand.trim() || null,
          size: size.trim() || null,
          color: color.trim() || null,
          materials: materials.trim() || null,
          style: style.trim() || null,
          season,
          warmth: warmth ? Number(warmth) : null,
          waterproof,
          available,
          description: description.trim() || null,
        },
        photoUri: photoUri ?? undefined,
      });
      showToast(result.photoUploadError ? 'Vêtement ajouté, mais la photo n’a pas pu être envoyée.' : 'Vêtement ajouté à la garde-robe');
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Échec de l'ajout.");
    }
  }

  return (
    <Screen>
      <TopAppBar leading="close" onLeadingPress={() => router.back()} />
      <ScrollView contentContainerClassName="px-container-margin pb-16 pt-8" keyboardShouldPersistTaps="handled">
        <View className="mb-10">
          <PhotoPicker uri={photoUri} onChange={setPhotoUri} />
        </View>

        <View className="gap-10">
          <MinimalInput label="Nom" placeholder="ex. Blazer en laine" value={name} onChangeText={setName} />

          <SelectField label="Catégorie" options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />

          <View className="flex-row gap-8">
            <MinimalInput label="Taille" placeholder="ex. 38 / M" value={size} onChangeText={setSize} className="flex-1" />
            <MinimalInput label="Couleur" placeholder="ex. Bordeaux" value={color} onChangeText={setColor} className="flex-1" />
          </View>

          <View className="flex-row gap-8">
            <MinimalInput label="Marque" placeholder="ex. Céline" value={brand} onChangeText={setBrand} className="flex-1" />
            <MinimalInput label="Matières" placeholder="ex. Laine vierge" value={materials} onChangeText={setMaterials} className="flex-1" />
          </View>

          <MinimalInput label="Style" placeholder="ex. Tailleur, Décontracté..." value={style} onChangeText={setStyle} />

          <View>
            <AppText variant="label-caps" className="mb-2">
              Saison
            </AppText>
            <PillToggleGroup options={SEASON_OPTIONS} value={season} onChange={setSeason} />
          </View>

          <View>
            <AppText variant="label-caps" className="mb-2">
              Chaleur (1 = léger, 5 = très chaud)
            </AppText>
            <PillToggleGroup options={WARMTH_OPTIONS} value={warmth} onChange={setWarmth} />
          </View>

          <View className="flex-row items-center justify-between border-t border-border-fine pt-4">
            <View className="flex-1 pr-4">
              <AppText variant="headline-sm">Imperméable</AppText>
            </View>
            <SwitchToggle value={waterproof} onValueChange={setWaterproof} />
          </View>

          <View className="flex-row items-center justify-between border-t border-border-fine pt-4">
            <View className="flex-1 pr-4">
              <AppText variant="headline-sm">Disponible</AppText>
              <AppText variant="body-md" className="text-secondary">
                Désactivez si la pièce est actuellement au pressing ou prêtée.
              </AppText>
            </View>
            <SwitchToggle value={available} onValueChange={setAvailable} />
          </View>

          <MinimalInput
            label="Description"
            placeholder="Notes libres sur ce vêtement"
            value={description}
            onChangeText={setDescription}
            multiline
          />
        </View>

        {error ? (
          <AppText variant="body-md" className="mt-6 text-error">
            {error}
          </AppText>
        ) : null}

        <Button
          label="Ajouter à la garde-robe"
          loading={createGarment.isPending}
          onPress={handleSubmit}
          className="mt-10 py-5"
        />
      </ScrollView>
    </Screen>
  );
}
