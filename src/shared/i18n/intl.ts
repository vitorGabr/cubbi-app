import { enUS } from 'date-fns/locale/en-US';
import { es } from 'date-fns/locale/es';
import { ptBR } from 'date-fns/locale/pt-BR';
import type { Locale } from 'date-fns';

import type { AppLocale } from '@/shared/i18n/locale';

const intlLocales: Record<AppLocale, string> = {
  'pt-BR': 'pt-BR',
  en: 'en-US',
  es: 'es-ES',
};

const dateFnsLocales: Record<AppLocale, Locale> = {
  'pt-BR': ptBR,
  en: enUS,
  es,
};

export function intlLocale(locale: AppLocale): string {
  return intlLocales[locale];
}

export function dateFnsLocale(locale: AppLocale): Locale {
  return dateFnsLocales[locale];
}
