import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { EmptyState } from '@/components/ui/empty-state';
import { GarmentCard } from '@/components/ui/garment-card';
import { MinimalInput } from '@/components/ui/minimal-input';
import { Screen } from '@/components/ui/screen';
import { TopAppBar } from '@/components/ui/top-app-bar';
import { Icon } from '@/components/icon';
import { colors, MIN_TAP_TARGET } from '@/constants/theme';
import { useFavoriteGarmentIds, useGarments, useToggleGarmentFavorite } from '@/features/garments/hooks';
import type { GarmentCategory, Season } from '@/lib/api/types';

const CATEGORY_OPTIONS: { label: string; value: GarmentCategory }[] = [
  { label: 'Haut', value: 'top' },
  { label: 'Bas', value: 'bottom' },
  { label: 'Robe', value: 'dress' },
  { label: 'Manteau', value: 'outerwear' },
  { label: 'Chaussures', value: 'shoes' },
  { label: 'Accessoire', value: 'accessory' },
];

const SEASON_OPTIONS: { label: string; value: Season }[] = [
  { label: 'Printemps', value: 'spring' },
  { label: 'Été', value: 'summer' },
  { label: 'Automne', value: 'autumn' },
  { label: 'Hiver', value: 'winter' },
];

function FilterChip<T extends string>({
  label,
  active,
  options,
  onSelect,
  onClear,
}: {
  label: string;
  active: T | null;
  options: { label: string; value: T }[];
  onSelect: (value: T) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const activeLabel = options.find((o) => o.value === active)?.label;

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={{ minHeight: MIN_TAP_TARGET }}
        className="flex-row items-center gap-1"
      >
        <AppText variant="label-caps" className={activeLabel ? 'text-primary' : ''}>
          {activeLabel ?? label}
        </AppText>
        <Icon name="chevronDown" size={14} color={activeLabel ? colors.primary : colors.onSurface} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable className="flex-1 bg-black/30" onPress={() => setOpen(false)}>
          <View className="mt-32 gap-1 self-center rounded-md bg-surface-elevated p-2">
            {options.map((option) => (
              <Pressable
                key={option.value}
                onPress={() => {
                  onSelect(option.value);
                  setOpen(false);
                }}
                style={{ minHeight: MIN_TAP_TARGET, minWidth: 160 }}
                className="justify-center px-4"
              >
                <AppText variant="body-md" className={option.value === active ? 'text-primary' : ''}>
                  {option.label}
                </AppText>
              </Pressable>
            ))}
            <Pressable
              onPress={() => {
                onClear();
                setOpen(false);
              }}
              style={{ minHeight: MIN_TAP_TARGET }}
              className="justify-center px-4"
            >
              <AppText variant="label-caps">Effacer</AppText>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

export default function GardeRobeScreen() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<GarmentCategory | null>(null);
  const [season, setSeason] = useState<Season | null>(null);
  const [sort, setSort] = useState<'recent' | 'name'>('recent');

  const filters = useMemo(
    () => ({ search: search || undefined, category: category ?? undefined, season: season ?? undefined, sort }),
    [search, category, season, sort],
  );
  const { data: garments = [], isLoading } = useGarments(filters);
  const { data: favoriteIds = [] } = useFavoriteGarmentIds();
  const toggleFavorite = useToggleGarmentFavorite();

  return (
    <Screen edges={[]}>
      <TopAppBar trailing="addCircle" onTrailingPress={() => router.push('/(app)/garde-robe/nouveau')} />
      <FlatList
        contentContainerClassName="pb-32"
        ListHeaderComponent={
          <View>
            <View className="mb-6 px-container-margin pt-6">
              <AppText variant="display-lg" className="mb-2">
                Garde-robe
              </AppText>
              <AppText variant="body-md" className="max-w-xs text-secondary">
                Une collection organisée pour une sélection quotidienne sans effort.
              </AppText>
            </View>
            <Pressable
              onPress={() => router.push('/(app)/suggestion')}
              className="mb-6 mx-container-margin flex-row items-center justify-between border border-border-fine bg-accent-muted/40 px-4 py-3"
            >
              <View className="flex-row items-center gap-2">
                <Icon name="sparkles" size={18} color={colors.primary} />
                <AppText variant="label-caps" className="text-primary">
                  Suggestion du jour
                </AppText>
              </View>
              <Icon name="externalLink" size={16} color={colors.primary} />
            </Pressable>
            <View className="mb-6 px-container-margin">
              <MinimalInput
                placeholder="Rechercher un vêtement, une marque..."
                value={search}
                onChangeText={setSearch}
              />
            </View>
            <View className="mb-8 flex-row items-center gap-6 border-b border-border-fine px-container-margin pb-3">
              <FilterChip
                label="Catégorie"
                active={category}
                options={CATEGORY_OPTIONS}
                onSelect={setCategory}
                onClear={() => setCategory(null)}
              />
              <FilterChip
                label="Saison"
                active={season}
                options={SEASON_OPTIONS}
                onSelect={setSeason}
                onClear={() => setSeason(null)}
              />
              <Pressable
                onPress={() => setSort(sort === 'recent' ? 'name' : 'recent')}
                className="ml-auto flex-row items-center gap-1"
                style={{ minHeight: MIN_TAP_TARGET }}
              >
                <Icon name="sort" size={16} color={colors.onSurface} />
                <AppText variant="label-caps">{sort === 'recent' ? 'Récent' : 'Nom'}</AppText>
              </Pressable>
            </View>
          </View>
        }
        data={garments}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={{ paddingHorizontal: 24, columnGap: 12 }}
        renderItem={({ item, index }) => (
          <GarmentCard
            garment={item}
            className={`flex-1 ${index % 2 === 1 ? 'pt-8' : ''}`}
            onPress={() => router.push(`/(app)/garde-robe/${item.id}`)}
            favoriteActive={favoriteIds.includes(item.id)}
            onToggleFavorite={() => toggleFavorite.mutate(item.id)}
          />
        )}
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator className="mt-12" color={colors.primary} />
          ) : (
            <EmptyState
              icon="wardrobe"
              title="Garde-robe vide"
              description="Ajoutez votre premier vêtement pour commencer à composer des tenues."
              actionLabel="Ajouter un vêtement"
              onAction={() => router.push('/(app)/garde-robe/nouveau')}
            />
          )
        }
      />
    </Screen>
  );
}
