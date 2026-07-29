import { Redirect, Stack } from 'expo-router';

import { useAuth } from '@/features/auth/auth-context';

export default function AuthLayout() {
  const { isAuthenticated, isRestoring } = useAuth();

  if (!isRestoring && isAuthenticated) {
    return <Redirect href="/(app)/(tabs)/garde-robe" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
