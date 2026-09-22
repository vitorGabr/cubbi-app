import { differenceInCalendarDays } from 'date-fns/differenceInCalendarDays';
import { format } from 'date-fns/format';
import { formatDistanceStrict } from 'date-fns/formatDistanceStrict';
import { isSameMinute } from 'date-fns/isSameMinute';
import { isValid } from 'date-fns/isValid';
import { parseISO } from 'date-fns/parseISO';

import { dateFnsLocale } from '@/shared/i18n/intl';
import { getLocale } from '@/shared/i18n/locale-preference';
import { t } from '@/shared/i18n/translate';

export function formatDate(value: string): string {
  const date = validDate(value);
  return date ? formatWithPattern(date, t('dates:patterns.full')) : '';
}

export function formatCompactDate(value: string): string {
  const date = validDate(value);
  return date ? formatWithPattern(date, t('dates:patterns.compact')) : '';
}

export function formatCompactDateTime(value: string): string {
  const date = validDate(value);
  return date ? formatWithPattern(date, t('dates:patterns.compactDateTime')) : '';
}

export function formatRelativeDate(value: string, now: Date = new Date()): string {
  const date = validDate(value);

  if (!date || !isValid(now)) {
    return '';
  }

  if (isSameMinute(date, now)) {
    return t('dates:justNow');
  }

  return formatDistanceStrict(date, now, { addSuffix: true, locale: currentDateFnsLocale() });
}

export function formatShortRelativeDate(value: string, now: Date = new Date()): string {
  const date = validDate(value);

  if (!date || !isValid(now)) {
    return '';
  }

  const days = differenceInCalendarDays(now, date);

  if (days <= 0) {
    return t('dates:today');
  }
  if (days === 1) {
    return t('dates:yesterday');
  }
  if (days < 7) {
    return t('dates:daysAgo', { count: days });
  }

  return formatCompactDate(value);
}

export function formatMemberSince(value: string | Date): string {
  const date = new Date(value);
  return isValid(date)
    ? formatWithPattern(date, t('dates:patterns.monthYear')).replace('.', '')
    : '';
}

function formatWithPattern(date: Date, pattern: string): string {
  return format(date, pattern, { locale: currentDateFnsLocale() });
}

function currentDateFnsLocale() {
  return dateFnsLocale(getLocale());
}

function validDate(value: string): Date | null {
  const date = parseISO(value);
  return isValid(date) ? date : null;
}
