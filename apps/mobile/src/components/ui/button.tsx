import { ActivityIndicator, Pressable, type PressableProps } from 'react-native';

import { colors, MIN_TAP_TARGET } from '@/constants/theme';

import { AppText } from './app-text';

interface ButtonProps extends Omit<PressableProps, 'children'> {
  label: string;
  variant?: 'primary' | 'secondary' | 'destructive' | 'text';
  loading?: boolean;
  className?: string;
}

export function Button({
  label,
  variant = 'primary',
  loading = false,
  disabled,
  className = '',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const base = 'items-center justify-center px-8';
  const variantClass =
    variant === 'primary'
      ? 'bg-primary-container active:opacity-90'
      : variant === 'secondary'
        ? 'border border-on-surface active:bg-on-surface/5'
        : variant === 'destructive'
          ? 'border border-error active:bg-error/5'
          : '';
  const textClass = variant === 'primary' ? 'text-on-primary' : variant === 'destructive' ? 'text-error' : 'text-on-surface';
  const indicatorColor = variant === 'primary' ? colors.onPrimary : variant === 'destructive' ? colors.error : colors.onSurface;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      style={{ minHeight: MIN_TAP_TARGET }}
      className={`${base} ${variantClass} ${isDisabled ? 'opacity-50' : ''} ${className}`}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={indicatorColor} />
      ) : (
        <AppText variant="button" style={{ color: indicatorColor }} className={`tracking-[0.15em] ${textClass}`}>
          {label}
        </AppText>
      )}
    </Pressable>
  );
}
