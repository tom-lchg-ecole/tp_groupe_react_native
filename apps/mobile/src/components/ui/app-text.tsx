import { Text, type TextProps } from 'react-native';

const VARIANTS = {
  'display-lg': 'font-display-lg text-display-lg text-on-surface',
  'headline-md': 'font-headline-md text-headline-md text-on-surface',
  'headline-sm': 'font-headline-sm text-headline-sm text-on-surface',
  'headline-sm-italic': 'font-headline-sm-italic text-headline-sm text-on-surface',
  'body-lg': 'font-body-lg text-body-lg text-on-surface',
  'body-md': 'font-body-md text-body-md text-on-surface',
  'body-md-italic': 'font-body-md-italic text-body-md text-on-surface',
  'label-caps': 'font-label-caps text-label-caps uppercase text-secondary',
  button: 'font-button text-button uppercase text-on-primary',
} as const;

export type TextVariant = keyof typeof VARIANTS;

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  className?: string;
}

/** Point d'entrée unique pour la typographie Épure : évite de retaper font+text à chaque écran. */
export function AppText({ variant = 'body-md', className = '', ...props }: AppTextProps) {
  return <Text className={`${VARIANTS[variant]} ${className}`} {...props} />;
}
