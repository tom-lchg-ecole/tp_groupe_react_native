import type { PropsWithChildren } from 'react';
import { View, type ViewProps } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

interface ScreenProps extends PropsWithChildren<ViewProps> {
  edges?: Edge[];
}

/** Fond off-white standard + safe areas, pour éviter de le répéter sur chaque écran. */
export function Screen({ children, edges = ['bottom'], className = '', ...props }: ScreenProps) {
  return (
    <SafeAreaView edges={edges} className="flex-1 bg-background">
      <View className={`flex-1 ${className}`} {...props}>
        {children}
      </View>
    </SafeAreaView>
  );
}
