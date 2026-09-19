import * as SecureStore from 'expo-secure-store';

export function getRegisteredPushDevice(userId: string): string | null {
  const key = 'onde-ta.push-device.' + userId;
  return SecureStore.getItem(key) || null;
}

export function setRegisteredPushDevice(userId: string, deviceId: string | null): void {
  const key = 'onde-ta.push-device.' + userId;
  SecureStore.setItem(key, deviceId ?? '');
}
