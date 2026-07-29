import { BlurView } from 'expo-blur';
import { Pressable } from 'react-native';

import { colors, MIN_TAP_TARGET } from '@/constants/theme';

import { Icon } from '../icon';

interface FavoriteHeartButtonProps {
  active: boolean;
  onToggle: () => void;
  size?: number;
}

export function FavoriteHeartButton({ active, onToggle, size = 20 }: FavoriteHeartButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={active ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      onPress={onToggle}
      hitSlop={8}
      style={{ minWidth: MIN_TAP_TARGET, minHeight: MIN_TAP_TARGET }}
      className="items-center justify-center"
    >
      <BlurView intensity={60} tint="light" className="h-10 w-10 items-center justify-center rounded-full overflow-hidden">
        <Icon name="favorite" filled={active} size={size} color={colors.primary} />
      </BlurView>
    </Pressable>
  );
}
