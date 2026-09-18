import { Linking, Platform } from 'react-native';
import Purchases, { LOG_LEVEL, type PurchasesStoreProduct } from 'react-native-purchases';

import { resolveRevenueCatApiKey } from '@/features/subscriptions/services/revenuecat-api-key';
import { env } from '@/shared/config/env';

export type RevenueCatPackagePeriod = 'monthly' | 'annual' | 'other';

export type RevenueCatPackage = {
  identifier: string;
  productIdentifier: string;
  period: RevenueCatPackagePeriod;
  title: string;
  description: string;

  priceString: string;

  price: number;
  currencyCode: string;

  pricePerMonthString: string | null;

  freeTrialDays: number | null;
};

export type RevenueCatEntitlement = {
  productIdentifier: string | null;

  expirationDate: string | null;
  willRenew: boolean;
  store: string | null;
};

export type RevenueCatSnapshot = {
  hasActiveEntitlement: boolean;
  entitlement: RevenueCatEntitlement | null;

  managementUrl: string | null;
  packages: RevenueCatPackage[];
};

let configuredUserId: string | null | undefined;
let configurationQueue: Promise<void> = Promise.resolve();

export function isRevenueCatSupported(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

export function hasRevenueCatApiKey(): boolean {
  return getRevenueCatApiKey() !== undefined;
}

export function configureRevenueCat(userId: string | null): Promise<void> {
  const operation = configurationQueue.then(() => configureRevenueCatNow(userId));
  configurationQueue = operation.catch(() => undefined);

  return operation;
}

async function configureRevenueCatNow(userId: string | null): Promise<void> {
  const apiKey = getRevenueCatApiKey();

  if (apiKey === undefined) {
    return;
  }

  if (!(await Purchases.isConfigured())) {
    if (process.env.NODE_ENV !== 'production') {
      Purchases.setLogLevel(LOG_LEVEL.DEBUG);
    }

    Purchases.configure({ apiKey, appUserID: userId ?? undefined });
    configuredUserId = userId;

    return;
  }

  if (configuredUserId === userId) {
    return;
  }

  await (userId === null ? Purchases.logOut() : Purchases.logIn(userId));
  configuredUserId = userId;
}

export async function getRevenueCatSnapshot(): Promise<RevenueCatSnapshot> {
  const [customerInfo, offerings] = await Promise.all([
    Purchases.getCustomerInfo(),
    Purchases.getOfferings(),
  ]);
  const entitlement = customerInfo.entitlements.active[env.revenueCatEntitlementId];

  return {
    hasActiveEntitlement: entitlement !== undefined,
    entitlement:
      entitlement === undefined
        ? null
        : {
            productIdentifier: entitlement.productIdentifier,
            expirationDate: entitlement.expirationDate,
            willRenew: entitlement.willRenew,
            store: entitlement.store,
          },
    managementUrl: customerInfo.managementURL,
    packages: (offerings.current?.availablePackages ?? []).map((item) => ({
      identifier: item.identifier,
      productIdentifier: item.product.identifier,
      period: toPackagePeriod(item.packageType),
      title: item.product.title,
      description: item.product.description,
      priceString: item.product.priceString,
      price: item.product.price,
      currencyCode: item.product.currencyCode,
      pricePerMonthString: item.product.pricePerMonthString,
      freeTrialDays: toFreeTrialDays(item.product),
    })),
  };
}

function toFreeTrialDays(product: PurchasesStoreProduct): number | null {
  const intro = product.introPrice;

  if (intro !== null && intro.price === 0) {
    return periodToDays(intro.periodUnit, intro.periodNumberOfUnits * Math.max(intro.cycles, 1));
  }

  const freePhase = product.defaultOption?.freePhase;

  if (freePhase !== null && freePhase !== undefined) {
    return periodToDays(freePhase.billingPeriod.unit, freePhase.billingPeriod.value);
  }

  return null;
}

const daysPerUnit: Record<string, number> = {
  DAY: 1,
  WEEK: 7,
  MONTH: 30,
  YEAR: 365,
};

function periodToDays(unit: string, value: number): number | null {
  const days = daysPerUnit[unit.toUpperCase()];

  return days === undefined || value <= 0 ? null : days * value;
}

export async function openStoreManagement(managementUrl: string | null): Promise<void> {
  await Linking.openURL(managementUrl ?? storeFallbackUrl());
}

function storeFallbackUrl(): string {
  return Platform.OS === 'ios'
    ? 'https://apps.apple.com/account/subscriptions'
    : 'https://play.google.com/store/account/subscriptions';
}

function toPackagePeriod(packageType: string): RevenueCatPackagePeriod {
  if (packageType === 'ANNUAL') {
    return 'annual';
  }

  return packageType === 'MONTHLY' ? 'monthly' : 'other';
}

export async function purchaseRevenueCatPackage(packageIdentifier: string): Promise<void> {
  const offerings = await Purchases.getOfferings();
  const packageToPurchase = offerings.current?.availablePackages.find(
    (item) => item.identifier === packageIdentifier,
  );

  if (packageToPurchase === undefined) {
    throw new Error('O plano selecionado não está disponível no momento.');
  }

  try {
    await Purchases.purchasePackage(packageToPurchase);
  } catch (error: unknown) {
    if (!isUserCancelled(error)) {
      throw error;
    }
  }
}

export async function restoreRevenueCatPurchases(): Promise<void> {
  await Purchases.restorePurchases();
}

function getRevenueCatApiKey(): string | undefined {
  return resolveRevenueCatApiKey(Platform.OS, process.env.NODE_ENV !== 'production', env);
}

function isUserCancelled(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'userCancelled' in error &&
    error.userCancelled === true
  );
}
