import { differenceInCalendarDays } from 'date-fns/differenceInCalendarDays';
import { format } from 'date-fns/format';
import { isValid } from 'date-fns/isValid';
import { parseISO } from 'date-fns/parseISO';

import { dateFnsLocale } from '@/shared/i18n/intl';
import { getLocale } from '@/shared/i18n/locale-preference';
import { t } from '@/shared/i18n/translate';

export type ReminderDue = {
  label: string;

  urgent: boolean;
};

export function formatReminderDue(value: string, now: Date = new Date()): ReminderDue {
  const date = parseISO(value);

  if (!isValid(date) || !isValid(now)) {
    return { label: '', urgent: false };
  }

  const days = differenceInCalendarDays(date, now);
  const time = format(date, 'HH:mm');

  if (days < 0) {
    return { label: t('reminders:due.overdue'), urgent: true };
  }
  if (days === 0) {
    return { label: t('reminders:due.today', { time }), urgent: true };
  }
  if (days === 1) {
    return { label: t('reminders:due.tomorrow', { time }), urgent: false };
  }
  if (days < 7) {
    return { label: t('reminders:due.inDays', { count: days }), urgent: false };
  }

  return {
    label: format(date, t('reminders:due.shortDatePattern'), {
      locale: dateFnsLocale(getLocale()),
    }).replace('.', ''),
    urgent: false,
  };
}
