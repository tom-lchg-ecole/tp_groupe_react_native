import { Pressable, View } from 'react-native';

import { MIN_TAP_TARGET } from '@/constants/theme';

import { AppText } from './app-text';

interface Option<T extends string> {
  label: string;
  value: T;
}

interface PillToggleGroupProps<T extends string> {
  options: Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
}

/** Sélection unique par pastilles rectangulaires (saisons, occasions...). */
export function PillToggleGroup<T extends string>({
  options,
  value,
  onChange,
}: PillToggleGroupProps<T>) {
  return (
    <View className="flex-row flex-wrap gap-3">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            style={{ minHeight: MIN_TAP_TARGET }}
            className={`justify-center border px-4 ${
              active ? 'border-on-surface bg-on-surface' : 'border-border-fine bg-transparent'
            }`}
          >
            <AppText variant="label-caps" className={active ? 'text-white' : 'text-secondary'}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
