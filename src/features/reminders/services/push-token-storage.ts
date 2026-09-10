import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export function getRegisteredPushDevice(userId: string): string | null {
  const key = 'onde-ta.push-device.' + userId;
  const value =
    Platform.OS === 'web' ? globalThis.localStorage?.getItem(key) : SecureStore.getItem(key);
  return value || null;
}

export function setRegisteredPushDevice(userId: string, deviceId: string | null): void {
  const key = 'onde-ta.push-device.' + userId;
  if (Platform.OS === 'web') {
    globalThis.localStorage?.setItem(key, deviceId ?? '');
    return;
  }
  SecureStore.setItem(key, deviceId ?? '');
}
