import Purchases, { LOG_LEVEL, type PurchasesStoreProduct } from 'react-native-purchases';
import { Linking, Platform } from 'react-native';

import { env } from '@/config/env';
import { resolveRevenueCatApiKey } from '@/features/subscriptions/services/revenuecat-api-key';

/** A oferta tem mensal e anual; `other` existe só para não mentir sobre o que a loja devolveu. */
export type RevenueCatPackagePeriod = 'monthly' | 'annual' | 'other';

export type RevenueCatPackage = {
  identifier: string;
  productIdentifier: string;
  period: RevenueCatPackagePeriod;
  title: string;
  description: string;
  /** Preço do ciclo inteiro, já formatado pela loja ("R$ 299,00"). */
  priceString: string;
  /** Preço do ciclo inteiro em número, para calcular a economia do anual contra o mensal. */
  price: number;
  currencyCode: string;
  /**
   * Preço rateado por mês, formatado pela loja. A loja de testes e o StoreKit 1 podem não
   * preencher: a paywall calcula a partir de `price` quando vem nulo.
   */
  pricePerMonthString: string | null;
  /** Dias de teste grátis antes da primeira cobrança. Nulo quando o produto não tem trial. */
  freeTrialDays: number | null;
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
      price: item.product.price,
      currencyCode: item.product.currencyCode,
      pricePerMonthString: item.product.pricePerMonthString,
      freeTrialDays: toFreeTrialDays(item.product),
    })),
  };
}

/**
 * O trial chega por dois caminhos: `introPrice` (iOS e loja de testes) e, no Google Play, a
 * fase gratuita do plano base. Os dois viram dias porque é assim que a paywall fala com o usuário.
 */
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
