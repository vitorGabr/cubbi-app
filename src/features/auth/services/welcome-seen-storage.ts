import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const WELCOME_SEEN_KEY = 'onde-ta.welcome-seen';

export async function hasSeenWelcome(): Promise<boolean> {
  try {
    const value =
      Platform.OS === 'web'
        ? globalThis.localStorage?.getItem(WELCOME_SEEN_KEY)
        : await SecureStore.getItemAsync(WELCOME_SEEN_KEY);

    return value === 'true';
  } catch {
    return false;
  }
}

export async function markWelcomeAsSeen(): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(WELCOME_SEEN_KEY, 'true');
      return;
    }

    await SecureStore.setItemAsync(WELCOME_SEEN_KEY, 'true');
  } catch {}
}
