import { format, isValid, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';

import type {
  RevenueCatEntitlement,
  RevenueCatPackage,
} from '@/features/subscriptions/services/revenuecat';
import type {
  Subscription,
  SubscriptionPlan,
} from '@/features/subscriptions/types/subscription.types';

/** A partir daqui o plano gratuito está perto de acabar e a barra muda de cor. */
const warningRatio = 0.8;

export type UsageTone = 'normal' | 'warning' | 'full';

export type UsageMeter = {
  label: string;
  used: number;
  /** Texto à direita do contador: "100" ou "ilimitado". */
  limitLabel: string;
  /** Quanto da barra preencher, de 0 a 1. Sempre 0 quando não há teto. */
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

/**
 * O recibo local ganha do servidor: ele reflete a compra no instante em que ela acontece, enquanto
 * o `/me/subscription` só muda depois do sync. Sem SDK (web) o servidor preenche a mesma forma.
 */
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

/**
 * Nenhum plano é ilimitado hoje (`PRO_PLAN_LIMITS` no servidor tem teto), mas o contrato aceita
 * zero e o zero fica reservado para "sem limite".
 */
export function isUnlimited(limit: number): boolean {
  return !Number.isFinite(limit) || limit <= 0;
}

/** "10.000" em vez de "10000": o número aparece colado no rótulo, precisa ler rápido. */
export function formatUsageLimit(limit: number): string {
  return isUnlimited(limit) ? 'ilimitado' : new Intl.NumberFormat('pt-BR').format(limit);
}

/**
 * Os dois limites que o usuário sente no dia a dia. No plano gratuito eles são o argumento de
 * venda, por isso viram barra em vez de número solto.
 */
export function getUsageMeters(subscription: Subscription): UsageMeter[] {
  return [
    toMeter('itens', subscription.usage.nodes, subscription.limits.nodes),
    // `inventories` no contrato conta os nodes do topo — os espaços do usuário.
    toMeter('espaços', subscription.usage.inventories, subscription.limits.inventories),
  ];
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

/** "21 de agosto" — a data da próxima cobrança no cartão do plano. */
export function formatBillingDay(value: string | null): string | null {
  const date = validDate(value);

  return date === null ? null : format(date, "d 'de' MMMM", { locale: ptBR });
}

/**
 * A linha de cobrança do cartão do plano. Sem renovação a loja não vai cobrar nada de novo, então
 * o preço some e sobra só até quando o acesso vale.
 */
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

/**
 * O SDK devolve `APP_STORE` e a API REST que o servidor consome devolve `app_store` — o mesmo
 * campo chega nos dois formatos dependendo de quem respondeu primeiro.
 */
function normalizeStore(store: string | null): string | null {
  return store === null ? null : store.toUpperCase();
}

export function getStoreName(store: string | null): string {
  const key = normalizeStore(store);

  return (key === null ? undefined : storeNames[key]) ?? 'loja do aplicativo';
}

/** A loja da Apple é a única com identidade visual própria entre os ícones do app. */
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
