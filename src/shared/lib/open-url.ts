import { Alert, Linking } from 'react-native';

import { t } from '@/shared/i18n/translate';

export async function openUrl(url: string): Promise<void> {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(t('ui:openUrl.failedTitle'), t('ui:openUrl.failedBody'));
  }
}
