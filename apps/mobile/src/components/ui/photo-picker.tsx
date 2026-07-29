import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Pressable, View } from 'react-native';

import { colors } from '@/constants/theme';

import { AppText } from './app-text';
import { Icon } from '../icon';

interface PhotoPickerProps {
  uri: string | null;
  onChange: (uri: string) => void;
  label?: string;
}

const IMAGE_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.8,
  allowsEditing: true,
  aspect: [3, 4],
};

/** Prise de photo native ou choix en galerie, avec repli explicite vers la galerie si nécessaire. */
export function PhotoPicker({ uri, onChange, label = 'VUE ÉDITORIALE 01' }: PhotoPickerProps) {
  async function pickFromCamera() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Caméra indisponible',
        "L'accès à la caméra a été refusé. Vous pouvez choisir une photo depuis votre galerie à la place.",
      );
      return pickFromLibrary();
    }
    const result = await ImagePicker.launchCameraAsync(IMAGE_OPTIONS);
    if (!result.canceled && result.assets[0]) onChange(result.assets[0].uri);
  }

  async function pickFromLibrary() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Galerie indisponible', "L'accès à vos photos a été refusé.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync(IMAGE_OPTIONS);
    if (!result.canceled && result.assets[0]) onChange(result.assets[0].uri);
  }

  function openPicker() {
    Alert.alert('Ajouter une photo', undefined, [
      { text: 'Prendre une photo', onPress: pickFromCamera },
      { text: 'Choisir dans la galerie', onPress: pickFromLibrary },
      { text: 'Annuler', style: 'cancel' },
    ]);
  }

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        onPress={openPicker}
        className="aspect-[3/4] w-full overflow-hidden border border-border-fine bg-surface-container"
      >
        {uri ? (
          <Image source={{ uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
        ) : null}
        <View className="absolute inset-0 items-center justify-center bg-black/5">
          <Icon name="addPhoto" size={32} color={uri ? '#ffffff' : colors.onSurfaceVariant} />
          <AppText variant="label-caps" className={`mt-2 ${uri ? 'text-white' : ''}`}>
            {uri ? 'Modifier la photo' : 'Ajouter une photo'}
          </AppText>
        </View>
      </Pressable>
      <AppText variant="label-caps" className="mt-4 text-center">
        {label}
      </AppText>
    </View>
  );
}
