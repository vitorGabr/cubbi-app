import Constants from 'expo-constants';
import { isDevice } from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { PushDevicePlatform } from '@/features/reminders/types/reminder.types';

const ANDROID_CHANNEL_ID = 'reminders';

/**
 * Lembrete chegando com o app aberto ainda aparece como banner: o usuário pode
 * estar em outra tela do app e o aviso é sobre um item que não está à vista.
 */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Só faz sentido no aparelho: emulador e web não recebem push do Expo. */
export function supportsPushNotifications(): boolean {
  return isDevice && (Platform.OS === 'ios' || Platform.OS === 'android');
}

export function getPushPlatform(): PushDevicePlatform | null {
  return Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : null;
}

/**
 * Pede a permissão só quando ela ainda não foi decidida. Reperguntar depois de
 * um "não" não abre diálogo nenhum e ainda gastaria a única chance no iOS.
 */
export async function ensurePushPermission(): Promise<boolean> {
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

/** No Android 8+ a notificação só toca se o canal existir antes do primeiro envio. */
export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }

  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: 'Lembretes',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
  });
}

/**
 * O `projectId` do EAS é obrigatório no SDK 57 — sem ele o Expo não sabe para
 * qual projeto emitir o token.
 */
export async function getExpoPushToken(): Promise<string | null> {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;

  if (!projectId) {
    return null;
  }

  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  return token.data;
}
