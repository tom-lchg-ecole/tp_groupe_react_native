import { BlurView } from 'expo-blur';
import { Link, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, MIN_TAP_TARGET } from '@/constants/theme';

import { AppText } from './app-text';
import { Icon, type IconName } from '../icon';

interface TopAppBarProps {
  leading?: IconName | null;
  onLeadingPress?: () => void;
  title?: string;
  titleHref?: Href | null;
  trailing?: IconName | null;
  onTrailingPress?: () => void;
}

/** Barre haute glass (blur) avec hairline bas — cf. toutes les maquettes Épure. */
export function TopAppBar({
  leading = null,
  onLeadingPress,
  title = 'ÉPURE',
  titleHref = '/(app)/(tabs)/garde-robe',
  trailing = null,
  onTrailingPress,
}: TopAppBarProps) {
  return (
    <SafeAreaView edges={['top']} style={{ backgroundColor: colors.background }}>
      <BlurView
        intensity={80}
        tint="light"
        className="flex-row items-center justify-between px-container-margin py-4"
        style={{ borderBottomWidth: 0.5, borderBottomColor: colors.borderFine }}
      >
        <View style={{ minWidth: MIN_TAP_TARGET, minHeight: MIN_TAP_TARGET }} className="justify-center">
          {leading ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={onLeadingPress}
              style={{ minWidth: MIN_TAP_TARGET, minHeight: MIN_TAP_TARGET }}
              className="items-start justify-center"
            >
              <Icon name={leading} color={colors.primary} />
            </Pressable>
          ) : null}
        </View>
        {titleHref ? (
          <Link href={titleHref} asChild>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Aller à la garde-robe"
              style={{ minWidth: MIN_TAP_TARGET, minHeight: MIN_TAP_TARGET, justifyContent: 'center' }}
            >
              <AppText variant="display-lg" className="text-[24px] tracking-tighter text-primary">
                {title}
              </AppText>
            </Pressable>
          </Link>
        ) : (
          <AppText variant="display-lg" className="text-[24px] tracking-tighter text-primary">
            {title}
          </AppText>
        )}
        <View style={{ minWidth: MIN_TAP_TARGET, minHeight: MIN_TAP_TARGET }} className="justify-center items-end">
          {trailing ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={onTrailingPress}
              style={{ minWidth: MIN_TAP_TARGET, minHeight: MIN_TAP_TARGET }}
              className="items-end justify-center"
            >
              <Icon name={trailing} color={colors.primary} />
            </Pressable>
          ) : null}
        </View>
      </BlurView>
    </SafeAreaView>
  );
}
