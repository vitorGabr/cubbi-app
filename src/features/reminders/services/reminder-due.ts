import { differenceInCalendarDays } from 'date-fns/differenceInCalendarDays';
import { format } from 'date-fns/format';
import { isValid } from 'date-fns/isValid';
import { ptBR } from 'date-fns/locale/pt-BR';
import { parseISO } from 'date-fns/parseISO';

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
    return { label: 'Atrasado', urgent: true };
  }
  if (days === 0) {
    return { label: `Hoje, ${time}`, urgent: true };
  }
  if (days === 1) {
    return { label: `Amanhã, ${time}`, urgent: false };
  }
  if (days < 7) {
    return { label: `Em ${days} dias`, urgent: false };
  }

  return { label: format(date, 'dd MMM', { locale: ptBR }).replace('.', ''), urgent: false };
}
