import { format } from 'date-fns/format';
import { isValid } from 'date-fns/isValid';
import { parseISO } from 'date-fns/parseISO';

import type {
  RevenueCatEntitlement,
  RevenueCatPackage,
} from '@/features/subscriptions/services/revenuecat';
import type { Subscription } from '@/features/subscriptions/types/subscription.types';
import { dateFnsLocale, intlLocale } from '@/shared/i18n/intl';
import { getLocale } from '@/shared/i18n/locale-preference';
import { t } from '@/shared/i18n/translate';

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
  return isUnlimited(limit)
    ? t('subscriptions:summary.unlimited')
    : new Intl.NumberFormat(intlLocale(getLocale())).format(limit);
}

export function formatBillingDay(value: string | null): string | null {
  const date = validDate(value);

  return date === null
    ? null
    : format(date, t('subscriptions:summary.billingDayPattern'), {
        locale: dateFnsLocale(getLocale()),
      });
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
    return t('subscriptions:summary.accessUntil', { day });
  }

  if (activePackage === undefined) {
    return t('subscriptions:summary.renewsOn', { day });
  }

  return t('subscriptions:summary.renewsOnWithPrice', {
    day,
    price: formatPackagePrice(activePackage),
  });
}

export function formatPackagePrice(item: RevenueCatPackage): string {
  const suffixes: Record<RevenueCatPackage['period'], string> = {
    monthly: t('subscriptions:plans.perMonthSuffix'),
    annual: t('subscriptions:plans.perYearSuffix'),
    other: '',
  };

  return `${item.priceString}${suffixes[item.period]}`;
}

type StoreNameKey = 'web' | 'promotional' | 'test';

const storeNames: Record<string, string | StoreNameKey> = {
  APP_STORE: 'App Store',
  MAC_APP_STORE: 'App Store',
  PLAY_STORE: 'Google Play',
  AMAZON: 'Amazon',
  STRIPE: 'web',
  RC_BILLING: 'web',
  PADDLE: 'web',
  PROMOTIONAL: 'promotional',
  TEST_STORE: 'test',
};

function isStoreNameKey(value: string): value is StoreNameKey {
  return value === 'web' || value === 'promotional' || value === 'test';
}

export function getStoreName(store: string | null): string {
  const name = store === null ? undefined : storeNames[store.toUpperCase()];

  if (name === undefined) {
    return t('subscriptions:summary.stores.fallback');
  }

  return isStoreNameKey(name) ? t(`subscriptions:summary.stores.${name}`) : name;
}

function validDate(value: string | null): Date | null {
  if (value === null) {
    return null;
  }

  const date = parseISO(value);

  return isValid(date) ? date : null;
}
