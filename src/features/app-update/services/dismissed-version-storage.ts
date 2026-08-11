import * as SecureStore from 'expo-secure-store';

const DISMISSED_VERSION_KEY = 'app_update_dismissed_version';

export async function getDismissedVersion(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(DISMISSED_VERSION_KEY);
  } catch {
    return null;
  }
}

export async function setDismissedVersion(version: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(DISMISSED_VERSION_KEY, version);
  } catch {}
}
