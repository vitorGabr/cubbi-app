const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

type RelativeUnit = { singular: string; plural: string; milliseconds: number };

/**
 * Formatação manual em pt-BR: o Hermes (Android) não expõe Intl.RelativeTimeFormat.
 */
const relativeUnits: RelativeUnit[] = [
  { singular: 'ano', plural: 'anos', milliseconds: 365 * 24 * 60 * 60 * 1000 },
  { singular: 'mês', plural: 'meses', milliseconds: 30 * 24 * 60 * 60 * 1000 },
  { singular: 'semana', plural: 'semanas', milliseconds: 7 * 24 * 60 * 60 * 1000 },
  { singular: 'dia', plural: 'dias', milliseconds: 24 * 60 * 60 * 1000 },
  { singular: 'hora', plural: 'horas', milliseconds: 60 * 60 * 1000 },
  { singular: 'minuto', plural: 'minutos', milliseconds: 60 * 1000 },
];

export function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : dateFormatter.format(date);
}

/** Formato curto usado nos cartões compactos dos mockups: "12 jul 2026". */
export function formatCompactDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const parts = dateFormatter.formatToParts(date);
  const day = parts.find((part) => part.type === 'day')?.value ?? '';
  const month = parts.find((part) => part.type === 'month')?.value.replace('.', '') ?? '';
  const year = parts.find((part) => part.type === 'year')?.value ?? '';

  return `${day} ${month} ${year}`.trim();
}

/** "há 2 dias", "há 1 semana" — como nos mockups das listas de itens. */
export function formatRelativeDate(value: string, now: Date = new Date()): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const elapsed = date.getTime() - now.getTime();

  for (const unit of relativeUnits) {
    const amount = Math.round(elapsed / unit.milliseconds);

    if (amount !== 0) {
      const absolute = Math.abs(amount);
      const label = absolute === 1 ? unit.singular : unit.plural;

      return amount < 0 ? `há ${absolute} ${label}` : `em ${absolute} ${label}`;
    }
  }

  return 'agora mesmo';
}
