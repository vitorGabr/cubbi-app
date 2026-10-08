import { differenceInCalendarDays } from 'date-fns/differenceInCalendarDays';
import { differenceInDays } from 'date-fns/differenceInDays';
import { differenceInHours } from 'date-fns/differenceInHours';
import { differenceInMinutes } from 'date-fns/differenceInMinutes';
import { isValid } from 'date-fns/isValid';
import { parseISO } from 'date-fns/parseISO';

import { t } from '@/shared/i18n/translate';
import { formatShortRelativeDate } from '@/shared/lib/date';

const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;

function parsePast(value: string, now: Date): Date | null {
  const date = parseISO(value);

  return isValid(date) && isValid(now) ? date : null;
}

export function formatRequestAge(value: string, now: Date = new Date()): string {
  const date = parsePast(value, now);

  if (!date) {
    return '';
  }

  const minutes = Math.max(0, differenceInMinutes(now, date));

  if (minutes < 1) {
    return t('requests:time.now');
  }
  if (minutes < MINUTES_PER_HOUR) {
    return t('requests:time.minutesAgo', { count: minutes });
  }

  const hours = differenceInHours(now, date);

  if (hours < HOURS_PER_DAY) {
    return t('requests:time.hoursAgo', { count: hours });
  }

  return t('requests:time.daysAgo', { count: differenceInDays(now, date) });
}

export function formatActivityAge(value: string, now: Date = new Date()): string {
  const date = parsePast(value, now);

  if (!date) {
    return '';
  }

  if (differenceInCalendarDays(now, date) >= 1) {
    return formatShortRelativeDate(value, now);
  }

  const minutes = Math.max(0, differenceInMinutes(now, date));

  if (minutes < 1) {
    return t('requests:time.now');
  }
  if (minutes < MINUTES_PER_HOUR) {
    return t('requests:time.shortMinutes', { count: minutes });
  }

  return t('requests:time.shortHours', { count: differenceInHours(now, date) });
}
