import { differenceInCalendarDays } from 'date-fns/differenceInCalendarDays';
import { format } from 'date-fns/format';
import { formatDistanceStrict } from 'date-fns/formatDistanceStrict';
import { isSameMinute } from 'date-fns/isSameMinute';
import { isValid } from 'date-fns/isValid';
import { ptBR } from 'date-fns/locale/pt-BR';
import { parseISO } from 'date-fns/parseISO';

export function formatDate(value: string): string {
  const date = validDate(value);
  return date ? format(date, "dd 'de' MMM. 'de' yyyy", { locale: ptBR }) : '';
}

export function formatCompactDate(value: string): string {
  const date = validDate(value);
  return date ? format(date, 'dd MMM yyyy', { locale: ptBR }) : '';
}

export function formatCompactDateTime(value: string): string {
  const date = validDate(value);
  return date ? format(date, "dd MMM yyyy', às' HH:mm", { locale: ptBR }) : '';
}

export function formatRelativeDate(value: string, now: Date = new Date()): string {
  const date = validDate(value);

  if (!date || !isValid(now)) {
    return '';
  }

  if (isSameMinute(date, now)) {
    return 'agora mesmo';
  }

  return formatDistanceStrict(date, now, { addSuffix: true, locale: ptBR });
}

export function formatShortRelativeDate(value: string, now: Date = new Date()): string {
  const date = validDate(value);

  if (!date || !isValid(now)) {
    return '';
  }

  const days = differenceInCalendarDays(now, date);

  if (days <= 0) {
    return 'Hoje';
  }
  if (days === 1) {
    return 'Ontem';
  }
  if (days < 7) {
    return `${days} dias`;
  }

  return formatCompactDate(value);
}

export function formatMemberSince(value: string | Date): string {
  const date = new Date(value);
  return isValid(date) ? format(date, 'MMM yyyy', { locale: ptBR }).replace('.', '') : '';
}

function validDate(value: string): Date | null {
  const date = parseISO(value);
  return isValid(date) ? date : null;
}
