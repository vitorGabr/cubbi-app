import { getCalendars } from 'expo-localization';

/**
 * O contrato exige um IANA (`America/Sao_Paulo`) de até 64 caracteres. O
 * `expo-localization` é a fonte confiável no aparelho; `Intl` cobre a web e o
 * caso raro do calendário vir sem fuso.
 */
export function getDeviceTimezone(): string {
  const calendarTimezone = getCalendars()[0]?.timeZone;

  if (calendarTimezone) {
    return calendarTimezone;
  }

  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}
