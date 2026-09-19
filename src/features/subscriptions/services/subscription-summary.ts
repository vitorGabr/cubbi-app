import { format } from 'date-fns/format';
import { isValid } from 'date-fns/isValid';
import { parseISO } from 'date-fns/parseISO';
import { ptBR } from 'date-fns/locale/pt-BR';

import type {
  RevenueCatEntitlement,
  RevenueCatPackage,
} from '@/features/subscriptions/services/revenuecat';
import type { Subscription } from '@/features/subscriptions/types/subscription.types';

const usageLimitFormatter = new Intl.NumberFormat('pt-BR');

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

export function getStoreName(store: string | null): string {
  return (store === null ? undefined : storeNames[store.toUpperCase()]) ?? 'loja do aplicativo';
}

function validDate(value: string | null): Date | null {
  if (value === null) {
    return null;
  }

  const date = parseISO(value);

  return isValid(date) ? date : null;
}
