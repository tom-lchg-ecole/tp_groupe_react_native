import { router } from 'expo-router';
import { Alert, ScrollView, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { TopAppBar } from '@/components/ui/top-app-bar';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/auth-context';
import { useFavoriteGarments, useGarments } from '@/features/garments/hooks';
import { useFavoriteOutfits, useOutfits } from '@/features/outfits/hooks';

function StatColumn({ value, label }: { value: number; label: string }) {
  return (
    <View className="items-center">
      <AppText variant="headline-sm">{value}</AppText>
      <AppText variant="label-caps">{label}</AppText>
    </View>
  );
}

export default function ProfilScreen() {
  const { user, logout, updateProfile, changePassword, deleteAccount } = useAuth();
  const { showToast } = useToast();
  const { data: garments = [] } = useGarments({});
  const { data: outfits = [] } = useOutfits();
  const { data: favoriteGarments = [] } = useFavoriteGarments();
  const { data: favoriteOutfits = [] } = useFavoriteOutfits();

  function onEditProfile() {
    Alert.prompt(
      'Modifier le profil',
      'Votre nom affiché',
      async (value) => {
        if (value === undefined) return;
        try {
          await updateProfile(value);
          showToast('Profil mis à jour');
        } catch (e) {
          Alert.alert('Erreur', e instanceof Error ? e.message : 'Échec de la mise à jour.');
        }
      },
      'plain-text',
      user?.displayName,
    );
  }

  function onChangePassword() {
    Alert.prompt(
      'Changer le mot de passe',
      'Mot de passe actuel puis nouveau mot de passe',
      async (currentPassword) => {
        if (currentPassword === undefined) return;
        Alert.prompt(
          'Nouveau mot de passe',
          'Au moins 8 caractères',
          async (newPassword) => {
            if (newPassword === undefined) return;
            try {
              await changePassword(currentPassword, newPassword);
              showToast('Mot de passe modifié');
            } catch (e) {
              Alert.alert('Erreur', e instanceof Error ? e.message : 'Échec du changement.');
            }
          },
          'secure-text',
        );
      },
      'secure-text',
    );
  }

  function onDeleteAccount() {
    Alert.alert(
      'Supprimer le compte',
      'Cette action est définitive et supprimera votre garde-robe et vos tenues.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            await deleteAccount();
            router.replace('/(auth)/login');
          },
        },
      ],
    );
  }

  function onLogout() {
    Alert.alert('Se déconnecter', undefined, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Se déconnecter',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  }

  function onSettings() {
    Alert.alert('Compte', undefined, [
      { text: 'Modifier le profil', onPress: onEditProfile },
      { text: 'Changer le mot de passe', onPress: onChangePassword },
      { text: 'Supprimer mon compte', onPress: onDeleteAccount, style: 'destructive' },
      { text: 'Se déconnecter', onPress: onLogout, style: 'destructive' },
      { text: 'Annuler', style: 'cancel' },
    ]);
  }

  return (
    <Screen edges={[]}>
      <TopAppBar trailing="settings" onTrailingPress={onSettings} />
      <ScrollView contentContainerClassName="pb-32 pt-8">
        <View className="items-center px-container-margin">
          <View className="mb-6 h-24 w-24 items-center justify-center rounded-full border border-border-fine bg-surface-container">
            <AppText variant="headline-md">{user?.displayName?.charAt(0) ?? '?'}</AppText>
          </View>
          <AppText variant="headline-md" className="mb-1">
            {user?.displayName}
          </AppText>
          <AppText variant="label-caps" className="mb-8">
            {user?.email}
          </AppText>

          <View className="mb-4 flex-row gap-12">
            <StatColumn value={garments.length} label="Vêtements" />
            <StatColumn value={outfits.length} label="Tenues" />
            <StatColumn value={favoriteGarments.length + favoriteOutfits.length} label="Favoris" />
          </View>

          <Button label="Se déconnecter" variant="destructive" onPress={onLogout} className="mt-10 w-full py-4" />
        </View>
      </ScrollView>
    </Screen>
  );
}
