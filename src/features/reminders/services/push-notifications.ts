import Constants, { AppOwnership } from 'expo-constants';
import { isDevice } from 'expo-device';
import type { EventSubscription } from 'expo-notifications';
import { Platform } from 'react-native';

import type { PushDevicePlatform } from '@/features/reminders/types/reminder.types';

const ANDROID_CHANNEL_ID = 'reminders';
type NotificationsModule = typeof import('expo-notifications');

let notificationsPromise: Promise<NotificationsModule> | undefined;

async function loadNotifications(): Promise<NotificationsModule | null> {
  if (!supportsPushNotifications()) {
    return null;
  }

  notificationsPromise ??= import('expo-notifications').then((notifications) => {
    notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });

    return notifications;
  });

  return notificationsPromise;
}

export function supportsPushNotifications(): boolean {
  const isExpoGo = Constants.appOwnership === AppOwnership.Expo;
  return !isExpoGo && isDevice && (Platform.OS === 'ios' || Platform.OS === 'android');
}

export function getPushPlatform(): PushDevicePlatform | null {
  return Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : null;
}

export async function ensurePushPermission(): Promise<boolean> {
  const Notifications = await loadNotifications();

  if (!Notifications) {
    return false;
  }

  const current = await Notifications.getPermissionsAsync();

  if (current.granted) {
    return true;
  }

  if (!current.canAskAgain) {
    return false;
  }

  const requested = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: true, allowSound: true },
  });

  return requested.granted;
}

export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }

  const Notifications = await loadNotifications();

  if (!Notifications) {
    return;
  }

  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: 'Lembretes',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
  });
}

export async function getExpoPushToken(): Promise<string | null> {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;

  if (!projectId) {
    return null;
  }

  const Notifications = await loadNotifications();

  if (!Notifications) {
    return null;
  }

  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  return token.data;
}

export async function addPushNotificationResponseListener(
  onNodePress: (nodeId: string) => void,
): Promise<EventSubscription | null> {
  const Notifications = await loadNotifications();

  if (!Notifications) {
    return null;
  }

  return Notifications.addNotificationResponseReceivedListener((response) => {
    const nodeId = response.notification.request.content.data?.nodeId;

    if (typeof nodeId === 'string' && nodeId.length > 0) {
      onNodePress(nodeId);
    }
  });
}
