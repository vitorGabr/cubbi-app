import { format } from 'date-fns/format';
import { isValid } from 'date-fns/isValid';
import { parseISO } from 'date-fns/parseISO';
import { ptBR } from 'date-fns/locale/pt-BR';

import type {
  RevenueCatEntitlement,
  RevenueCatPackage,
} from '@/features/subscriptions/services/revenuecat';
import type {
  Subscription,
  SubscriptionPlan,
} from '@/features/subscriptions/types/subscription.types';

const warningRatio = 0.8;
const usageLimitFormatter = new Intl.NumberFormat('pt-BR');

export type UsageTone = 'normal' | 'warning' | 'full';

export type UsageMeter = {
  label: string;
  used: number;

  limitLabel: string;

  ratio: number;
  tone: UsageTone;
};

const planNames: Record<SubscriptionPlan, string> = {
  free: 'Gratuito',
  pro: 'Mensal',
};

export function getPlanName(plan: SubscriptionPlan): string {
  return planNames[plan];
}

export function resolveEntitlement(
  local: RevenueCatEntitlement | null,
  server: Subscription | undefined,
): RevenueCatEntitlement | null {
  if (local !== null) {
    return local;
  }

  if (server === undefined || server.plan !== 'pro') {
    return null;
  }

  return {
    productIdentifier: server.productId,
    expirationDate: server.expiresAt,
    willRenew: server.willRenew,
    store: server.store,
  };
}

export function isUnlimited(limit: number): boolean {
  return !Number.isFinite(limit) || limit <= 0;
}

export function formatUsageLimit(limit: number): string {
  return isUnlimited(limit) ? 'ilimitado' : usageLimitFormatter.format(limit);
}

export function getUsageMeters(subscription: Subscription): UsageMeter[] {
  return [toMeter('itens', subscription.usage.nodes, subscription.limits.nodes)];
}

function toMeter(label: string, used: number, limit: number): UsageMeter {
  if (isUnlimited(limit)) {
    return { label, used, limitLabel: 'ilimitado', ratio: 0, tone: 'normal' };
  }

  const ratio = clamp(used / limit);

  return {
    label,
    used,
    limitLabel: formatUsageLimit(limit),
    ratio,
    tone: used >= limit ? 'full' : ratio >= warningRatio ? 'warning' : 'normal',
  };
}

export function formatBillingDay(value: string | null): string | null {
  const date = validDate(value);

  return date === null ? null : format(date, "d 'de' MMMM", { locale: ptBR });
}

export function formatBillingLine(
  entitlement: RevenueCatEntitlement | null,
  activePackage: RevenueCatPackage | undefined,
): string | null {
  if (entitlement === null) {
    return null;
  }

  const day = formatBillingDay(entitlement.expirationDate);

  if (day === null) {
    return null;
  }

  if (!entitlement.willRenew) {
    return `Acesso até ${day}`;
  }

  if (activePackage === undefined) {
    return `Renova em ${day}`;
  }

  return `Renova em ${day} · ${formatPackagePrice(activePackage)}`;
}

const periodSuffixes: Record<RevenueCatPackage['period'], string> = {
  monthly: '/mês',
  annual: '/ano',
  other: '',
};

export function formatPackagePrice(item: RevenueCatPackage): string {
  return `${item.priceString}${periodSuffixes[item.period]}`;
}

const storeNames: Record<string, string> = {
  APP_STORE: 'App Store',
  MAC_APP_STORE: 'App Store',
  PLAY_STORE: 'Google Play',
  AMAZON: 'Amazon',
  STRIPE: 'web',
  RC_BILLING: 'web',
  PADDLE: 'web',
  PROMOTIONAL: 'cortesia',
  TEST_STORE: 'loja de testes',
};

function normalizeStore(store: string | null): string | null {
  return store === null ? null : store.toUpperCase();
}

export function getStoreName(store: string | null): string {
  const key = normalizeStore(store);

  return (key === null ? undefined : storeNames[key]) ?? 'loja do aplicativo';
}

export function isAppleStore(store: string | null): boolean {
  const key = normalizeStore(store);

  return key === 'APP_STORE' || key === 'MAC_APP_STORE';
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function validDate(value: string | null): Date | null {
  if (value === null) {
    return null;
  }

  const date = parseISO(value);

  return isValid(date) ? date : null;
}
