import { format } from 'date-fns/format';
import { formatDistanceStrict } from 'date-fns/formatDistanceStrict';
import { isSameMinute } from 'date-fns/isSameMinute';
import { isValid } from 'date-fns/isValid';
import { parseISO } from 'date-fns/parseISO';
import { ptBR } from 'date-fns/locale/pt-BR';

export function formatDate(value: string): string {
  const date = validDate(value);
  return date ? format(date, "dd 'de' MMM. 'de' yyyy", { locale: ptBR }) : '';
}

/** Formato curto usado nos cartões compactos dos mockups: "12 jul 2026". */
export function formatCompactDate(value: string): string {
  const date = validDate(value);
  return date ? format(date, 'dd MMM yyyy', { locale: ptBR }) : '';
}

/** Data com hora, usada onde o horário importa (lembretes): "12 jul 2026, às 09:00". */
export function formatCompactDateTime(value: string): string {
  const date = validDate(value);
  return date ? format(date, "dd MMM yyyy', às' HH:mm", { locale: ptBR }) : '';
}

/** "há 2 dias", "há 1 semana" — como nos mockups das listas de itens. */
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

function validDate(value: string): Date | null {
  const date = parseISO(value);
  return isValid(date) ? date : null;
}
