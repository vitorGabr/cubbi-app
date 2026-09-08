import { getCalendars } from 'expo-localization';

export function getDeviceTimezone(): string {
  const calendarTimezone = getCalendars()[0]?.timeZone;

  if (calendarTimezone) {
    return calendarTimezone;
  }

  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}
