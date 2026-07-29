import { useState } from 'react';
import { FlatList, Modal, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, MIN_TAP_TARGET } from '@/constants/theme';

import { AppText } from './app-text';
import { Icon } from '../icon';

interface Option<T extends string> {
  label: string;
  value: T;
}

interface SelectFieldProps<T extends string> {
  label: string;
  placeholder?: string;
  options: Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
}

/** Sélecteur custom (pas de style natif) pour catégorie/style/etc., ouvre une liste modale. */
export function SelectField<T extends string>({
  label,
  placeholder = 'Sélectionner...',
  options,
  value,
  onChange,
}: SelectFieldProps<T>) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <View>
      <AppText variant="label-caps" className="mb-2">
        {label}
      </AppText>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={{ minHeight: MIN_TAP_TARGET, borderBottomWidth: 1, borderBottomColor: colors.borderFine }}
        className="flex-row items-center justify-between py-2"
      >
        <AppText variant="body-lg" className={selected ? '' : 'text-on-surface-variant/50'}>
          {selected ? selected.label : placeholder}
        </AppText>
        <Icon name="chevronDown" size={16} color={colors.secondary} />
      </Pressable>

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <Pressable className="flex-1 bg-black/30" onPress={() => setOpen(false)} />
        <SafeAreaView edges={['bottom']} className="bg-surface" style={{ maxHeight: '70%' }}>
          <View className="items-center py-3">
            <View className="h-1 w-12 rounded-full bg-surface-container-highest" />
          </View>
          <AppText variant="headline-sm" className="px-container-margin pb-4">
            {label}
          </AppText>
          <FlatList
            data={options}
            keyExtractor={(item) => item.value}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onChange(item.value);
                  setOpen(false);
                }}
                style={{ minHeight: MIN_TAP_TARGET }}
                className="flex-row items-center justify-between border-t border-border-fine px-container-margin"
              >
                <AppText variant="body-lg">{item.label}</AppText>
                {item.value === value ? <Icon name="check" size={18} color={colors.primary} /> : null}
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}
