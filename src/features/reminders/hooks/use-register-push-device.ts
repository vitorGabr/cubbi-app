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
  // Só marca depois do 201: se a chamada falhar, a próxima abertura tenta de novo.
  setRegisteredPushToken(token);
}

/**
 * Registra o aparelho para receber os lembretes e leva o usuário ao item quando
 * ele toca na notificação. Roda uma vez por sessão logada, no layout do grupo
 * `(app)`.
 */
export function useRegisterPushDevice(isAuthenticated: boolean): void {
  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    // Falha de permissão ou de rede não pode derrubar a navegação: o app segue
    // funcionando sem push e tenta de novo na próxima abertura.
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
