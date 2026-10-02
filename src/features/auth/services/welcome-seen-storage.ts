import * as SecureStore from 'expo-secure-store';

const WELCOME_SEEN_KEY = 'onde-ta.welcome-seen';

export function hasSeenWelcome(): boolean {
  try {
    return SecureStore.getItem(WELCOME_SEEN_KEY) === 'true';
  } catch {
    return false;
  }
}

export function clearWelcomeSeen(): void {
  try {
    SecureStore.setItem(WELCOME_SEEN_KEY, 'false');
  } catch {}
}

export function markWelcomeAsSeen(): void {
  try {
    SecureStore.setItem(WELCOME_SEEN_KEY, 'true');
  } catch {}
}
