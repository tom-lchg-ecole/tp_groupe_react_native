import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { MinimalInput } from '@/components/ui/minimal-input';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/auth-context';

export default function LoginScreen() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setError(null);
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace('/(app)/(tabs)/garde-robe');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Connexion impossible.');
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
          <View className="mb-12 items-center">
            <AppText variant="display-lg" className="mb-2 tracking-tighter text-primary">
              ÉPURE
            </AppText>
            <AppText variant="label-caps">L&apos;art de l&apos;essentiel</AppText>
          </View>

          <View className="gap-8">
            <MinimalInput
              label="E-mail"
              placeholder="votre@email.com"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
            <View>
              <View className="mb-2 flex-row items-center justify-between">
                <AppText variant="label-caps">Mot de passe</AppText>
                <Pressable onPress={() => showToast('Fonctionnalité à venir')}>
                  <AppText variant="label-caps" className="text-[10px] text-secondary">
                    Oublié ?
                  </AppText>
                </Pressable>
              </View>
              <MinimalInput
                placeholder="••••••••"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />
            </View>
          </View>

          {error ? (
            <AppText variant="body-md" className="mt-4 text-error">
              {error}
            </AppText>
          ) : null}

          <Button
            label="Connexion"
            loading={loading}
            onPress={handleSubmit}
            className="mt-8 py-4"
          />

          <View className="mt-12 items-center border-t border-border-fine pt-8">
            <AppText variant="body-md" className="mb-4 text-secondary">
              Vous n&apos;avez pas de compte ?
            </AppText>
            <Link href="/(auth)/register" asChild>
              <Pressable>
                <AppText variant="label-caps" className="text-on-surface underline">
                  Créer un compte
                </AppText>
              </Pressable>
            </Link>
          </View>
        </BlurView>
      </KeyboardAvoidingView>
    </View>
  );
}
