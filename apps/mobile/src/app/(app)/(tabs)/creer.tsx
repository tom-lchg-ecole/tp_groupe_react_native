import { useEffect } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';

import { Screen } from '@/components/ui/screen';

/** Jamais affiché en usage normal : le tabPress de _layout.tsx intercepte l'appui sur cet onglet. */
export default function CreerScreen() {
  useEffect(() => {
    Alert.alert('Créer', undefined, [
      { text: 'Nouveau vêtement', onPress: () => router.replace('/(app)/garde-robe/nouveau') },
      { text: 'Nouvelle tenue', onPress: () => router.replace('/(app)/tenues/nouvelle') },
      { text: 'Annuler', style: 'cancel', onPress: () => router.replace('/(app)/(tabs)/garde-robe') },
    ]);
  }, []);

  return <Screen />;
}
