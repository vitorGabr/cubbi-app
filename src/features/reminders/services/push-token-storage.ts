import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const PUSH_TOKEN_KEY = 'onde-ta.push-token';

export function getRegisteredPushToken(): string | null {
  try {
    const value =
      Platform.OS === 'web'
        ? globalThis.localStorage?.getItem(PUSH_TOKEN_KEY)
        : SecureStore.getItem(PUSH_TOKEN_KEY);

    return value ?? null;
  } catch {
    return null;
  }
}

export function setRegisteredPushToken(token: string): void {
  try {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(PUSH_TOKEN_KEY, token);
      return;
    }

    SecureStore.setItem(PUSH_TOKEN_KEY, token);
  } catch {}
}
