import Purchases, { LOG_LEVEL } from 'react-native-purchases';
import { Platform } from 'react-native';

import { env } from '@/config/env';

export type RevenueCatPackage = {
  identifier: string;
  title: string;
  description: string;
  price: string;
};

/**
 * Leitura local do SDK. É só um atalho enquanto o `/me/subscription` não revalida o recibo —
 * o plano de verdade sempre vem do servidor.
 */
export type RevenueCatSnapshot = {
  hasActiveEntitlement: boolean;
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
  // O layout pode trocar de `loading` para autenticado antes da primeira configuração terminar.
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

  // Trocar de conta não reconfigura o SDK: `logIn`/`logOut` migram as compras para o novo usuário.
  await (userId === null ? Purchases.logOut() : Purchases.logIn(userId));
  configuredUserId = userId;
}

export async function getRevenueCatSnapshot(): Promise<RevenueCatSnapshot> {
  const [customerInfo, offerings] = await Promise.all([
    Purchases.getCustomerInfo(),
    Purchases.getOfferings(),
  ]);

  return {
    hasActiveEntitlement:
      customerInfo.entitlements.active[env.revenueCatEntitlementId] !== undefined,
    packages: (offerings.current?.availablePackages ?? []).map((item) => ({
      identifier: item.identifier,
      title: item.product.title,
      description: item.product.description,
      price: item.product.priceString,
    })),
  };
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
    // Fechar a folha de pagamento vira erro no SDK, mas para a tela é só desistência: sai calado.
    if (!isUserCancelled(error)) {
      throw error;
    }
  }
}

export async function restoreRevenueCatPurchases(): Promise<void> {
  await Purchases.restorePurchases();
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

function isUserCancelled(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'userCancelled' in error &&
    error.userCancelled === true
  );
}
