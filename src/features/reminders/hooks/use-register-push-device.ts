import { router } from 'expo-router';
import { useEffect } from 'react';

import {
  addPushNotificationResponseListener,
  ensureAndroidChannel,
  ensurePushPermission,
  getExpoPushToken,
  getPushPlatform,
  supportsPushNotifications,
} from '@/features/reminders/services/push-notifications';
import { registeredPushDevice } from '@/features/reminders/services/registered-push-device';
import { registerPushDevice } from '@/features/reminders/services/apis';

async function syncPushDevice(): Promise<string | null> {
  const platform = getPushPlatform();

  if (!supportsPushNotifications() || !platform) {
    return null;
  }

  await ensureAndroidChannel();

  if (!(await ensurePushPermission())) {
    return null;
  }

  const token = await getExpoPushToken();

  if (!token) {
    return null;
  }

  const device = await registerPushDevice({ token, platform });
  return device.id;
}

export function useRegisterPushDevice(userId: string | undefined): void {
  useEffect(() => {
    if (!userId) {
      return;
    }

    void registeredPushDevice.register(userId, syncPushDevice).catch(() => undefined);

    let isCancelled = false;
    let removeSubscription: (() => void) | undefined;

    void addPushNotificationResponseListener((nodeId) => router.push(`/nodes/${nodeId}`))
      .then((subscription) => {
        if (isCancelled) {
          subscription?.remove();
          return;
        }

        removeSubscription = () => subscription?.remove();
      })
      .catch(() => undefined);

    return () => {
      isCancelled = true;
      removeSubscription?.();
    };
  }, [userId]);
}
