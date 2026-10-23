import { addDays } from 'date-fns/addDays';
import { format } from 'date-fns/format';
import { isAfter } from 'date-fns/isAfter';

import { applyReminderTime } from '@/features/reminders/services/reminder-presets';
import { type ReminderWeekday, reminderWeekdays } from '@/features/reminders/types/reminder.types';
import { dateFnsLocale } from '@/shared/i18n/intl';
import type { AppLocale } from '@/shared/i18n/locale';
import { getLocale } from '@/shared/i18n/locale-preference';
import { t } from '@/shared/i18n/translate';

export type WeekdayLabelWidth = 'narrow' | 'wide';

const workWeek: readonly ReminderWeekday[] = [1, 2, 3, 4, 5];
const weekend: readonly ReminderWeekday[] = [0, 6];

export function orderedWeekdays(locale: AppLocale = getLocale()): ReminderWeekday[] {
  const weekStartsOn = dateFnsLocale(locale).options?.weekStartsOn ?? 0;

  return [...reminderWeekdays.slice(weekStartsOn), ...reminderWeekdays.slice(0, weekStartsOn)];
}

export function weekdayLabel(
  weekday: ReminderWeekday,
  width: WeekdayLabelWidth,
  locale: AppLocale = getLocale(),
): string {
  const label = dateFnsLocale(locale).localize.day(weekday, { width });

  return label.charAt(0).toLocaleUpperCase(locale) + label.slice(1);
}

export function toggleRepeatDay(
  days: readonly ReminderWeekday[],
  weekday: ReminderWeekday,
): ReminderWeekday[] {
  const selected = days.includes(weekday);

  return reminderWeekdays.filter((day) => (day === weekday ? !selected : days.includes(day)));
}

export function describeRepeatDays(
  days: readonly ReminderWeekday[],
  locale: AppLocale = getLocale(),
): string {
  if (days.length === 0) {
    return t('reminders:repeat.once');
  }
  if (days.length === reminderWeekdays.length) {
    return t('reminders:repeat.everyDay');
  }
  if (hasExactly(days, workWeek)) {
    return t('reminders:repeat.workWeek');
  }
  if (hasExactly(days, weekend)) {
    return t('reminders:repeat.weekend');
  }

  return orderedWeekdays(locale)
    .filter((weekday) => days.includes(weekday))
    .map((weekday) => t(`reminders:repeat.days.${weekday}`))
    .join(', ');
}

export function nextRepeatOccurrence(
  now: Date,
  reminderTime: string,
  days: readonly ReminderWeekday[],
): Date | undefined {
  return Array.from({ length: reminderWeekdays.length + 1 }, (_, offset) =>
    applyReminderTime(addDays(now, offset), reminderTime),
  ).find((candidate) => isAfter(candidate, now) && days.some((day) => day === candidate.getDay()));
}

export function formatNextRepeat(date: Date, locale: AppLocale = getLocale()): string {
  return format(date, t('reminders:repeat.nextPattern'), {
    locale: dateFnsLocale(locale),
  }).replaceAll('.', '');
}

function hasExactly(
  days: readonly ReminderWeekday[],
  expected: readonly ReminderWeekday[],
): boolean {
  return days.length === expected.length && expected.every((day) => days.includes(day));
}
