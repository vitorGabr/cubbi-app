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
import {
  getRegisteredPushToken,
  setRegisteredPushToken,
} from '@/features/reminders/services/push-token-storage';
import { registerPushDevice } from '@/features/reminders/services/apis';

async function syncPushDevice(): Promise<void> {
  const platform = getPushPlatform();

  if (!supportsPushNotifications() || !platform) {
    return;
  }

  await ensureAndroidChannel();

  if (!(await ensurePushPermission())) {
    return;
  }

  const token = await getExpoPushToken();

  if (!token || token === getRegisteredPushToken()) {
    return;
  }

  await registerPushDevice({ token, platform });

  setRegisteredPushToken(token);
}

export function useRegisterPushDevice(isAuthenticated: boolean): void {
  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    void syncPushDevice().catch(() => undefined);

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
  }, [isAuthenticated]);
}
