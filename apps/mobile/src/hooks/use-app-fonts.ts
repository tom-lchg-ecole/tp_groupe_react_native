import {
  EBGaramond_500Medium,
  EBGaramond_500Medium_Italic,
} from '@expo-google-fonts/eb-garamond';
import {
  HankenGrotesk_400Regular,
  HankenGrotesk_400Regular_Italic,
  HankenGrotesk_500Medium,
  HankenGrotesk_600SemiBold,
} from '@expo-google-fonts/hanken-grotesk';
import { useFonts } from 'expo-font';

/** Charge exactement les graisses utilisées par les tokens typographiques (tailwind.config.js). */
export function useAppFonts() {
  return useFonts({
    EBGaramond_500Medium,
    EBGaramond_500Medium_Italic,
    HankenGrotesk_400Regular,
    HankenGrotesk_400Regular_Italic,
    HankenGrotesk_500Medium,
    HankenGrotesk_600SemiBold,
  });
}
