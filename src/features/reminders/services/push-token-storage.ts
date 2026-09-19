import * as SecureStore from 'expo-secure-store';

function pushDeviceKey(userId: string): string {
  return 'onde-ta.push-device.' + userId;
}

export function getRegisteredPushDevice(userId: string): string | null {
  return SecureStore.getItem(pushDeviceKey(userId)) || null;
}

export function setRegisteredPushDevice(userId: string, deviceId: string | null): void {
  SecureStore.setItem(pushDeviceKey(userId), deviceId ?? '');
}
