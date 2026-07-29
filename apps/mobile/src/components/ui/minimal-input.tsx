import { useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { colors } from '@/constants/theme';

import { AppText } from './app-text';

interface MinimalInputProps extends TextInputProps {
  label?: string;
  error?: string;
}

/** Champ minimaliste : uniquement un trait bas, qui passe en noir au focus (cf. maquettes Épure). */
export function MinimalInput({ label, error, onFocus, onBlur, className = '', ...props }: MinimalInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View>
      {label ? (
        <AppText variant="label-caps" className="mb-2">
          {label}
        </AppText>
      ) : null}
      <TextInput
        className={`py-2 font-body-lg text-body-lg text-on-surface ${className}`}
        placeholderTextColor={`${colors.onSurfaceVariant}66`}
        style={{
          borderBottomWidth: 1,
          borderBottomColor: error ? colors.error : focused ? colors.onSurface : colors.borderFine,
        }}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        {...props}
      />
      {error ? (
        <AppText variant="body-md" className="mt-1 text-error">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
