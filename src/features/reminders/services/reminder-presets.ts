import { addDays, format, isAfter, nextMonday, set, startOfDay } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';

export type ReminderPresetId = 'today' | 'tomorrow' | 'nextWeek';

export type ReminderPreset = {
  id: ReminderPresetId;
  label: string;
  /** Linha de baixo do cartão: "18:00", "ter, 09:00", "seg, 24 ago". */
  hint: string;
  date: Date;
  /** "Hoje" fica apagado quando o horário preferido já passou. */
  disabled: boolean;
};

/** Horário padrão quando o servidor ainda não respondeu as preferências. */
export const defaultReminderTime = '09:00';

/**
 * As abreviações do date-fns em pt-BR vêm com ponto ("ter.", "ago."); os
 * mockups mostram sem.
 */
function withoutAbbreviationDots(value: string): string {
  return value.replaceAll('.', '');
}

/** Aceita só `HH:mm` (o mesmo formato que a API guarda); qualquer outra coisa cai no padrão. */
export function parseReminderTime(reminderTime: string): { hours: number; minutes: number } {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(reminderTime);

  if (!match) {
    return parseReminderTime(defaultReminderTime);
  }

  return { hours: Number(match[1]), minutes: Number(match[2]) };
}

/** Aplica o horário preferido a um dia, zerando segundos para o ISO sair limpo. */
export function applyReminderTime(day: Date, reminderTime: string): Date {
  const { hours, minutes } = parseReminderTime(reminderTime);
  return set(startOfDay(day), { hours, minutes, seconds: 0, milliseconds: 0 });
}

export function buildReminderPresets(now: Date, reminderTime: string): ReminderPreset[] {
  const today = applyReminderTime(now, reminderTime);
  const tomorrow = applyReminderTime(addDays(now, 1), reminderTime);
  // `nextMonday` sempre pula para a semana seguinte quando hoje já é segunda,
  // que é o comportamento esperado de "próxima semana".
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
