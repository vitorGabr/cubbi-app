import { addDays } from 'date-fns/addDays';
import { format } from 'date-fns/format';
import { isAfter } from 'date-fns/isAfter';
import { set } from 'date-fns/set';
import { startOfDay } from 'date-fns/startOfDay';

import { dateFnsLocale } from '@/shared/i18n/intl';
import { getLocale } from '@/shared/i18n/locale-preference';
import { t } from '@/shared/i18n/translate';

export type ReminderPresetId = 'today' | 'tomorrow' | 'in30Days';

export type ReminderPreset = {
  id: ReminderPresetId;
  label: string;
  hint: string;
  date: Date;
  disabled: boolean;
};

export const defaultReminderTime = '09:00';
function withoutAbbreviationDots(value: string): string {
  return value.replaceAll('.', '');
}

export function parseReminderTime(reminderTime: string): { hours: number; minutes: number } {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(reminderTime);

  if (!match) {
    return parseReminderTime(defaultReminderTime);
  }

  return { hours: Number(match[1]), minutes: Number(match[2]) };
}

export function toReminderTime(date: Date): string {
  return format(date, 'HH:mm');
}

export function applyReminderTime(day: Date, reminderTime: string): Date {
  const { hours, minutes } = parseReminderTime(reminderTime);
  return set(startOfDay(day), { hours, minutes });
}

export function buildReminderPresets(now: Date, reminderTime: string): ReminderPreset[] {
  const locale = dateFnsLocale(getLocale());
  const today = applyReminderTime(now, reminderTime);
  const tomorrow = applyReminderTime(addDays(now, 1), reminderTime);
  const in30Days = applyReminderTime(addDays(now, 30), reminderTime);

  return [
    {
      id: 'today',
      label: t('reminders:presets.today'),
      hint: format(today, 'HH:mm'),
      date: today,
      disabled: !isAfter(today, now),
    },
    {
      id: 'tomorrow',
      label: t('reminders:presets.tomorrow'),
      hint: withoutAbbreviationDots(
        format(tomorrow, t('reminders:presets.tomorrowHintPattern'), { locale }),
      ),
      date: tomorrow,
      disabled: false,
    },
    {
      id: 'in30Days',
      label: t('reminders:presets.in30Days'),
      hint: withoutAbbreviationDots(
        format(in30Days, t('reminders:presets.in30DaysHintPattern'), { locale }),
      ),
      date: in30Days,
      disabled: false,
    },
  ];
}
