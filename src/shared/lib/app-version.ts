import * as Application from 'expo-application';

import { t } from '@/shared/i18n/translate';

export function appVersionLabel(): string {
  const version = Application.nativeApplicationVersion;
  return version ? t('settings:appUpdate.version', { version }) : '';
}
