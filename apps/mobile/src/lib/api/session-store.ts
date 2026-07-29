import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const REFRESH_TOKEN_KEY = 'epure.refreshToken';

/** Persists only the refresh token; the access token intentionally stays in memory. */
export class SessionStore {
  async getRefreshToken(): Promise<string | null> {
    if (Platform.OS === 'web') return globalThis.sessionStorage?.getItem(REFRESH_TOKEN_KEY) ?? null;
    return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  }

  async setRefreshToken(refreshToken: string): Promise<void> {
    if (Platform.OS === 'web') {
      globalThis.sessionStorage?.setItem(REFRESH_TOKEN_KEY, refreshToken);
      return;
    }
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
  }

  async clear(): Promise<void> {
    if (Platform.OS === 'web') {
      globalThis.sessionStorage?.removeItem(REFRESH_TOKEN_KEY);
      return;
    }
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  }
}

export const sessionStore = new SessionStore();
