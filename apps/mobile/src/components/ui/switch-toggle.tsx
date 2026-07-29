import { Switch, type SwitchProps } from 'react-native';

import { colors } from '@/constants/theme';

/** Enrobage du Switch natif avec les couleurs Épure (piste bordeaux à l'activation). */
export function SwitchToggle(props: SwitchProps) {
  return (
    <Switch
      trackColor={{ false: colors.surfaceContainer, true: colors.primaryContainer }}
      thumbColor="#ffffff"
      ios_backgroundColor={colors.surfaceContainer}
      {...props}
    />
  );
}
