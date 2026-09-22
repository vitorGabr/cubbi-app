import '@/shared/i18n/i18n';

import { getDeviceLocale } from '@/shared/i18n/device-locale';
import { initializeLocalePreference } from '@/shared/i18n/locale-preference';
import {
  readLocalePreference,
  writeLocalePreference,
} from '@/shared/i18n/locale-preference-storage';

export function initializeLocale(): void {
  initializeLocalePreference({
    readPreference: readLocalePreference,
    writePreference: writeLocalePreference,
    deviceLocale: getDeviceLocale,
  });
}
