import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { MinimalInput } from '@/components/ui/minimal-input';
import { useAuth } from '@/features/auth/auth-context';

/**
 * Pas de maquette dédiée (docs/design ne fournit que l'écran de connexion) : même gabarit
 * visuel, avec les champs d'inscription réels.
 */
export default function RegisterScreen() {
  const { register } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setError(null);
    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }
    setLoading(true);
    try {
      await register(email.trim(), password, displayName.trim());
      router.replace('/(app)/(tabs)/garde-robe');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Inscription impossible.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View className="flex-1 bg-background">
      <Image
        source={{ uri: 'https://picsum.photos/seed/epure-auth/800/1400' }}
        style={{ position: 'absolute', inset: 0 }}
        contentFit="cover"
        blurRadius={6}
      />
      <View className="absolute inset-0 bg-black/20" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 items-center justify-center px-container-margin"
      >
        <BlurView intensity={90} tint="light" className="w-full max-w-[420px] overflow-hidden p-10">
          <View className="mb-10 items-center">
            <AppText variant="display-lg" className="mb-2 tracking-tighter text-primary">
              ÉPURE
            </AppText>
            <AppText variant="label-caps">Créer un compte</AppText>
          </View>

          <View className="gap-6">
            <MinimalInput label="Nom" placeholder="Votre nom" value={displayName} onChangeText={setDisplayName} />
            <MinimalInput
              label="E-mail"
              placeholder="votre@email.com"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
            <MinimalInput
              label="Mot de passe"
              placeholder="••••••••"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
            <MinimalInput
              label="Confirmation"
              placeholder="••••••••"
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />
          </View>

          {error ? (
            <AppText variant="body-md" className="mt-4 text-error">
              {error}
            </AppText>
          ) : null}

          <Button label="Créer mon compte" loading={loading} onPress={handleSubmit} className="mt-8 py-4" />

          <View className="mt-10 items-center border-t border-border-fine pt-6">
            <Link href="/(auth)/login" asChild>
              <Pressable>
                <AppText variant="label-caps" className="text-on-surface underline">
                  J&apos;ai déjà un compte
                </AppText>
              </Pressable>
            </Link>
          </View>
        </BlurView>
      </KeyboardAvoidingView>
    </View>
  );
}
