import * as IntentLauncher from 'expo-intent-launcher';
import { Alert, Linking, Platform } from 'react-native';

const ANDROID_MAIN_ACTION = 'android.intent.action.MAIN';
const ANDROID_EMAIL_CATEGORY = 'android.intent.category.APP_EMAIL';
const ANDROID_NEW_TASK_FLAG = 268_435_456;
const IOS_MAIL_URL = 'message://';

async function launchMailApp(): Promise<void> {
  if (Platform.OS === 'android') {
    await IntentLauncher.startActivityAsync(ANDROID_MAIN_ACTION, {
      category: ANDROID_EMAIL_CATEGORY,
      flags: ANDROID_NEW_TASK_FLAG,
    });
    return;
  }
  await Linking.openURL(IOS_MAIL_URL);
}

export async function openMailApp(): Promise<void> {
  try {
    await launchMailApp();
  } catch {
    Alert.alert(
      'Não foi possível abrir o e-mail',
      'Abra seu app de e-mail manualmente para encontrar o link.',
    );
  }
}
