import { Redirect, Stack } from 'expo-router';

import { useAuth } from '@/features/auth/auth-context';

export default function AppLayout() {
  const { isAuthenticated, isRestoring } = useAuth();

  if (!isRestoring && !isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="garde-robe/nouveau" options={{ presentation: 'modal' }} />
      <Stack.Screen name="garde-robe/[id]" />
      <Stack.Screen name="tenues/nouvelle" options={{ presentation: 'modal' }} />
      <Stack.Screen name="tenues/[id]" />
      <Stack.Screen name="suggestion" />
    </Stack>
  );
}
