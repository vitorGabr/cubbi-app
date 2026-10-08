import ptBRCommon from '@/shared/i18n/locales/pt-BR/common.json';
import ptBRAuth from '@/shared/i18n/locales/pt-BR/auth.json';
import ptBRNodes from '@/shared/i18n/locales/pt-BR/nodes.json';
import ptBRProperties from '@/shared/i18n/locales/pt-BR/properties.json';
import ptBRReminders from '@/shared/i18n/locales/pt-BR/reminders.json';
import ptBRSubscriptions from '@/shared/i18n/locales/pt-BR/subscriptions.json';
import ptBRSettings from '@/shared/i18n/locales/pt-BR/settings.json';
import ptBRUi from '@/shared/i18n/locales/pt-BR/ui.json';
import ptBRErrors from '@/shared/i18n/locales/pt-BR/errors.json';
import ptBRDates from '@/shared/i18n/locales/pt-BR/dates.json';
import ptBRInsights from '@/shared/i18n/locales/pt-BR/insights.json';
import ptBRAssistant from '@/shared/i18n/locales/pt-BR/assistant.json';
import ptBRCatalog from '@/shared/i18n/locales/pt-BR/catalog.json';
import enCommon from '@/shared/i18n/locales/en/common.json';
import enAuth from '@/shared/i18n/locales/en/auth.json';
import enNodes from '@/shared/i18n/locales/en/nodes.json';
import enProperties from '@/shared/i18n/locales/en/properties.json';
import enReminders from '@/shared/i18n/locales/en/reminders.json';
import enSubscriptions from '@/shared/i18n/locales/en/subscriptions.json';
import enSettings from '@/shared/i18n/locales/en/settings.json';
import enUi from '@/shared/i18n/locales/en/ui.json';
import enErrors from '@/shared/i18n/locales/en/errors.json';
import enDates from '@/shared/i18n/locales/en/dates.json';
import enInsights from '@/shared/i18n/locales/en/insights.json';
import enAssistant from '@/shared/i18n/locales/en/assistant.json';
import enCatalog from '@/shared/i18n/locales/en/catalog.json';
import esCommon from '@/shared/i18n/locales/es/common.json';
import esAuth from '@/shared/i18n/locales/es/auth.json';
import esNodes from '@/shared/i18n/locales/es/nodes.json';
import esProperties from '@/shared/i18n/locales/es/properties.json';
import esReminders from '@/shared/i18n/locales/es/reminders.json';
import esSubscriptions from '@/shared/i18n/locales/es/subscriptions.json';
import esSettings from '@/shared/i18n/locales/es/settings.json';
import esUi from '@/shared/i18n/locales/es/ui.json';
import esErrors from '@/shared/i18n/locales/es/errors.json';
import esDates from '@/shared/i18n/locales/es/dates.json';
import esInsights from '@/shared/i18n/locales/es/insights.json';
import esAssistant from '@/shared/i18n/locales/es/assistant.json';
import esCatalog from '@/shared/i18n/locales/es/catalog.json';

export const namespaces = [
  'common',
  'auth',
  'nodes',
  'properties',
  'reminders',
  'subscriptions',
  'settings',
  'ui',
  'errors',
  'dates',
  'insights',
  'assistant',
  'catalog',
] as const;

export type Namespace = (typeof namespaces)[number];

export const resources = {
  'pt-BR': {
    common: ptBRCommon,
    auth: ptBRAuth,
    nodes: ptBRNodes,
    properties: ptBRProperties,
    reminders: ptBRReminders,
    subscriptions: ptBRSubscriptions,
    settings: ptBRSettings,
    ui: ptBRUi,
    errors: ptBRErrors,
    dates: ptBRDates,
    insights: ptBRInsights,
    assistant: ptBRAssistant,
    catalog: ptBRCatalog,
  },
  en: {
    common: enCommon,
    auth: enAuth,
    nodes: enNodes,
    properties: enProperties,
    reminders: enReminders,
    subscriptions: enSubscriptions,
    settings: enSettings,
    ui: enUi,
    errors: enErrors,
    dates: enDates,
    insights: enInsights,
    assistant: enAssistant,
    catalog: enCatalog,
  },
  es: {
    common: esCommon,
    auth: esAuth,
    nodes: esNodes,
    properties: esProperties,
    reminders: esReminders,
    subscriptions: esSubscriptions,
    settings: esSettings,
    ui: esUi,
    errors: esErrors,
    dates: esDates,
    insights: esInsights,
    assistant: esAssistant,
    catalog: esCatalog,
  },
} as const;
