import * as SecureStore from 'expo-secure-store';

const DISMISSED_VERSION_KEY = 'app_update_dismissed_version';

export function getDismissedVersion(): string | null {
  try {
    return SecureStore.getItem(DISMISSED_VERSION_KEY);
  } catch {
    return null;
  }
}

export function setDismissedVersion(version: string): void {
  try {
    SecureStore.setItem(DISMISSED_VERSION_KEY, version);
  } catch {}
}
