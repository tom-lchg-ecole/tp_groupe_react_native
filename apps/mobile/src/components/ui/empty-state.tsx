import { View } from 'react-native';

import { colors } from '@/constants/theme';

import { AppText } from './app-text';
import { Button } from './button';
import { Icon, type IconName } from '../icon';

interface EmptyStateProps {
  icon: IconName;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon, title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center px-container-margin py-24">
      <Icon name={icon} size={48} color={colors.outline} />
      <AppText variant="headline-md" className="mb-2 mt-6 text-center">
        {title}
      </AppText>
      <AppText variant="body-md" className="max-w-xs text-center text-secondary">
        {description}
      </AppText>
      {actionLabel ? (
        <Button label={actionLabel} onPress={onAction} className="mt-8 py-3" />
      ) : null}
    </View>
  );
}
