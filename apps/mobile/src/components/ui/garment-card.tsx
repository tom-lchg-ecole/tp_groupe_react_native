import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';

import type { Garment } from '@/lib/api/types';

import { AppText } from './app-text';
import { FavoriteHeartButton } from './favorite-heart-button';
import { Icon } from '../icon';
import { colors } from '@/constants/theme';

const CATEGORY_LABELS: Record<Garment['category'], string> = {
  top: 'Haut',
  bottom: 'Bas',
  dress: 'Robe',
  outerwear: 'Manteau',
  shoes: 'Chaussures',
  accessory: 'Accessoire',
};

interface GarmentCardProps {
  garment: Garment;
  onPress?: () => void;
  selected?: boolean;
  favoriteActive?: boolean;
  onToggleFavorite?: () => void;
  className?: string;
}

/** Carte vêtement réutilisée : garde-robe, favoris, sélecteur de composition de tenue. */
export function GarmentCard({
  garment,
  onPress,
  selected,
  favoriteActive,
  onToggleFavorite,
  className = '',
}: GarmentCardProps) {
  const photo = garment.photos[0]?.url;

  return (
    <Pressable onPress={onPress} className={className}>
      <View
        className="mb-3 aspect-[3/4] w-full overflow-hidden bg-surface-container"
        style={selected ? { borderWidth: 1, borderColor: colors.primary } : undefined}
      >
        {photo ? (
          <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
        ) : (
          <View className="flex-1 items-center justify-center">
            <Icon name="wardrobe" color={colors.outline} size={28} />
          </View>
        )}
        {selected ? (
          <View className="absolute right-2 top-2 rounded-full bg-primary p-1">
            <Icon name="check" filled size={14} color="#ffffff" />
          </View>
        ) : null}
        {onToggleFavorite ? (
          <View className="absolute right-2 top-2">
            <FavoriteHeartButton active={Boolean(favoriteActive)} onToggle={onToggleFavorite} size={16} />
          </View>
        ) : null}
      </View>
      <AppText variant="label-caps" className="mb-1 tracking-widest">
        {CATEGORY_LABELS[garment.category]}
      </AppText>
      <AppText variant="headline-sm" className="text-[16px] leading-tight" numberOfLines={1}>
        {garment.name}
      </AppText>
    </Pressable>
  );
}
