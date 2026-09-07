import { addDays } from 'date-fns/addDays';
import { format } from 'date-fns/format';
import { isAfter } from 'date-fns/isAfter';
import { nextMonday } from 'date-fns/nextMonday';
import { set } from 'date-fns/set';
import { startOfDay } from 'date-fns/startOfDay';
import { ptBR } from 'date-fns/locale/pt-BR';

export type ReminderPresetId = 'today' | 'tomorrow' | 'nextWeek';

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

export function applyReminderTime(day: Date, reminderTime: string): Date {
  const { hours, minutes } = parseReminderTime(reminderTime);
  return set(startOfDay(day), { hours, minutes, seconds: 0, milliseconds: 0 });
}

export function buildReminderPresets(now: Date, reminderTime: string): ReminderPreset[] {
  const today = applyReminderTime(now, reminderTime);
  const tomorrow = applyReminderTime(addDays(now, 1), reminderTime);
  const nextWeek = applyReminderTime(nextMonday(now), reminderTime);

  return [
    {
      id: 'today',
      label: 'Hoje',
      hint: format(today, 'HH:mm'),
      date: today,
      disabled: !isAfter(today, now),
    },
    {
      id: 'tomorrow',
      label: 'Amanhã',
      hint: withoutAbbreviationDots(format(tomorrow, 'EEEEEE, HH:mm', { locale: ptBR })),
      date: tomorrow,
      disabled: false,
    },
    {
      id: 'nextWeek',
      label: 'Próxima semana',
      hint: withoutAbbreviationDots(format(nextWeek, 'EEEEEE, dd MMM', { locale: ptBR })),
      date: nextWeek,
      disabled: false,
    },
  ];
}
