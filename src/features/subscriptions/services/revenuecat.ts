import Purchases, { LOG_LEVEL } from 'react-native-purchases';
import { Platform } from 'react-native';

import { env } from '@/config/env';

export const revenueCatEntitlementId = env.revenueCatEntitlementId;

export type RevenueCatCustomerState = {
  isActive: boolean;
  productId: string | null;
  expiresAt: string | null;
};

export type RevenueCatPackage = {
  identifier: string;
  title: string;
  description: string;
  price: string;
};

let configuredApiKey: string | undefined;
let configuredUserId: string | null | undefined;

export function isRevenueCatSupported(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

export function hasRevenueCatApiKey(): boolean {
  return getRevenueCatApiKey() !== undefined;
}

export async function configureRevenueCat(userId: string | null): Promise<void> {
  if (!isRevenueCatSupported()) {
    return;
  }

  const apiKey = getRevenueCatApiKey();

  if (apiKey === undefined) {
    return;
  }

  if (configuredApiKey !== apiKey) {
    if (process.env.NODE_ENV !== 'production') {
      Purchases.setLogLevel(LOG_LEVEL.DEBUG);
    }

    Purchases.configure({ apiKey, appUserID: userId ?? undefined });
    configuredApiKey = apiKey;
    configuredUserId = userId;

    return;
  }

  if (configuredUserId === userId) {
    return;
  }

  if (userId === null) {
    await Purchases.logOut();
  } else {
    await Purchases.logIn(userId);
  }

  configuredUserId = userId;
}

export async function getRevenueCatCustomerState(): Promise<RevenueCatCustomerState> {
  if (!(await isConfigured())) {
    return emptyCustomerState();
  }

  return toCustomerState(await Purchases.getCustomerInfo());
}

export async function getRevenueCatPackages(): Promise<RevenueCatPackage[]> {
  if (!(await isConfigured())) {
    return [];
  }

  const offerings = await Purchases.getOfferings();

  return (offerings.current?.availablePackages ?? []).map((item) => ({
    identifier: item.identifier,
    title: item.product.title,
    description: item.product.description,
    price: item.product.priceString,
  }));
}

export async function purchaseRevenueCatPackage(
  packageIdentifier: string,
): Promise<RevenueCatCustomerState> {
  const offerings = await Purchases.getOfferings();
  const packageToPurchase = offerings.current?.availablePackages.find(
    (item) => item.identifier === packageIdentifier,
  );

  if (packageToPurchase === undefined) {
    throw new Error('O plano selecionado não está disponível no momento.');
  }

  const result = await Purchases.purchasePackage(packageToPurchase);

  return toCustomerState(result.customerInfo);
}

export async function restoreRevenueCatPurchases(): Promise<RevenueCatCustomerState> {
  if (!(await isConfigured())) {
    return emptyCustomerState();
  }

  return toCustomerState(await Purchases.restorePurchases());
}

function getRevenueCatApiKey(): string | undefined {
  if (Platform.OS === 'ios') {
    return env.revenueCatIosApiKey ?? env.revenueCatTestStoreApiKey;
  }

  if (Platform.OS === 'android') {
    return env.revenueCatAndroidApiKey ?? env.revenueCatTestStoreApiKey;
  }

  return undefined;
}

async function isConfigured(): Promise<boolean> {
  return isRevenueCatSupported() && hasRevenueCatApiKey() && Purchases.isConfigured();
}

function toCustomerState(
  customerInfo: Awaited<ReturnType<typeof Purchases.getCustomerInfo>>,
): RevenueCatCustomerState {
  const entitlement = customerInfo.entitlements.active[revenueCatEntitlementId];

  return {
    isActive: entitlement !== undefined,
    productId: entitlement?.productIdentifier ?? null,
    expiresAt: entitlement?.expirationDate ?? null,
  };
}

function emptyCustomerState(): RevenueCatCustomerState {
  return {
    isActive: false,
    productId: null,
    expiresAt: null,
  };
}
