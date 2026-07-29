import { BlurView } from 'expo-blur';
import { Tabs, router } from 'expo-router';
import { Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { colors, MIN_TAP_TARGET } from '@/constants/theme';

const TAB_BAR_ICON_BASE_OFFSET = 3;

/**
 * Décision de composition (voir docs/design/todo-frontend.md §4) : sans module Post, pas de
 * tab "Fil social". 4 tabs Tier 1 + un point d'entrée central "Créer" qui ouvre un choix
 * (nouveau vêtement / nouvelle tenue) plutôt que de switcher un 5e onglet de contenu.
 */
function TabIcon(name: IconName) {
  const TabIconComponent = ({ color, focused }: { color: string; focused: boolean }) => (
    <Icon name={name} color={color} filled={focused} size={24} />
  );

  TabIconComponent.displayName = `TabIcon(${name})`;
  return TabIconComponent;
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const tabBarIconOffset = TAB_BAR_ICON_BASE_OFFSET + insets.bottom / 3;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.onSurface,
        tabBarShowLabel: false,
        tabBarStyle: {
          position: 'absolute',
          height: MIN_TAP_TARGET + insets.bottom,
          paddingBottom: 1,
          borderTopWidth: 0.5,
          borderTopColor: colors.borderFine,
          backgroundColor: 'transparent',
        },
        tabBarItemStyle: {
          minHeight: MIN_TAP_TARGET,
        },
        tabBarIconStyle: {
          transform: [{ translateY: tabBarIconOffset }],
        },
        tabBarBackground: () => (
          <BlurView intensity={90} tint="light" style={{ flex: 1 }} />
        ),
      }}
    >
      <Tabs.Screen name="garde-robe" options={{ tabBarIcon: TabIcon('wardrobe') }} />
      <Tabs.Screen name="tenues" options={{ tabBarIcon: TabIcon('grid') }} />
      <Tabs.Screen
        name="creer"
        options={{
          tabBarIcon: TabIcon('addCircle'),
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            Alert.alert('Créer', undefined, [
              { text: 'Nouveau vêtement', onPress: () => router.push('/(app)/garde-robe/nouveau') },
              { text: 'Nouvelle tenue', onPress: () => router.push('/(app)/tenues/nouvelle') },
              { text: 'Annuler', style: 'cancel' },
            ]);
          },
        }}
      />
      <Tabs.Screen name="favoris" options={{ tabBarIcon: TabIcon('favorite') }} />
      <Tabs.Screen name="profil" options={{ tabBarIcon: TabIcon('person') }} />
    </Tabs>
  );
}
