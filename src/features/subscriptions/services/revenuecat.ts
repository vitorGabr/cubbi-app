import Purchases, { LOG_LEVEL } from 'react-native-purchases';
import { Linking, Platform } from 'react-native';

import { env } from '@/config/env';

/** O produto é mensal; os outros valores existem só para não mentir sobre o que a loja devolveu. */
export type RevenueCatPackagePeriod = 'monthly' | 'annual' | 'other';

export type RevenueCatPackage = {
  identifier: string;
  productIdentifier: string;
  period: RevenueCatPackagePeriod;
  title: string;
  description: string;
  priceString: string;
};

/**
 * O recibo do ciclo atual, achatado. Vem do SDK quando ele existe; na web o `/me/subscription`
 * preenche a mesma forma, e é por isso que os campos são anuláveis aqui.
 */
export type RevenueCatEntitlement = {
  productIdentifier: string | null;
  /** Fim do ciclo atual — a data da próxima cobrança. Nulo em vitalício. */
  expirationDate: string | null;
  willRenew: boolean;
  store: string | null;
};

/**
 * Leitura local do SDK. É só um atalho enquanto o `/me/subscription` não revalida o recibo —
 * o plano de verdade sempre vem do servidor.
 */
export type RevenueCatSnapshot = {
  hasActiveEntitlement: boolean;
  entitlement: RevenueCatEntitlement | null;
  /** Link de gerenciamento da loja. Só existe quando há assinatura ativa nesta conta. */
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
    })),
  };
}

/**
 * Abre a gestão da assinatura na loja. O `managementURL` do SDK é o caminho certo (leva direto à
 * assinatura), mas ele só existe com compra ativa — sem ele resta a tela geral de assinaturas.
 */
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
