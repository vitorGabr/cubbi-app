import {
  FREE_IMAGES_PER_NODE,
  PREMIUM_IMAGES_PER_NODE,
} from '@/features/subscriptions/services/plan-access';
import { isUnlimited } from '@/features/subscriptions/services/subscription-summary';
import type { Subscription } from '@/features/subscriptions/types/subscription.types';

export type PaywallCopy = {
  title: string;
  subtitle: string;
  benefits: string[];
};

export type PaywallTone = 'accent' | 'limit';

export type PaywallHeadline = {
  tone: PaywallTone;
  badge: string;
  title: string;
  subtitle: string;
};

export type PaywallUsage = {
  used: number;
  limit: number;
};

const photosBenefit = 'Várias fotos por item';
const itemsBenefits = ['Itens ilimitados', 'Ambientes ilimitados'];
const cancelBenefit = 'Cancele quando quiser';

export const PAYWALL_BENEFITS: string[] = [...itemsBenefits, photosBenefit, cancelBenefit];

export const PAYWALL_FREE_BADGE = 'PLANO GRATUITO';
export const PAYWALL_LIMIT_BADGE = 'LIMITE ATINGIDO';
export const PAYWALL_PREMIUM_BADGE = 'PREMIUM ATIVO';

export function getPaywallCopy(
  reason: string | undefined,
  freeLimitLabel: string | null,
): PaywallCopy {
  if (reason === 'photos') {
    return {
      title: `Até ${PREMIUM_IMAGES_PER_NODE} fotos por item`,
      subtitle: `No plano gratuito cada item guarda ${FREE_IMAGES_PER_NODE} foto. Com o Premium são até ${PREMIUM_IMAGES_PER_NODE}, e você escolhe qual é a capa.`,
      benefits: [photosBenefit, ...itemsBenefits, cancelBenefit],
    };
  }

  return {
    title: 'Guarde quantos itens quiser',
    subtitle: freeLimitLabel
      ? `O plano gratuito vai até ${freeLimitLabel} itens. Com o Premium você cadastra quantos quiser.`
      : 'Com o Premium você cadastra quantos itens quiser.',
    benefits: [...PAYWALL_BENEFITS],
  };
}

/** Uso de itens do plano gratuito, ou `null` quando o limite é ilimitado/desconhecido. */
export function getPaywallUsage(server: Subscription | undefined): PaywallUsage | null {
  if (server === undefined || isUnlimited(server.limits.nodes)) {
    return null;
  }

  return { used: server.usage.nodes, limit: server.limits.nodes };
}

export function getPaywallHeadline(copy: PaywallCopy, usage: PaywallUsage | null): PaywallHeadline {
  if (usage === null || usage.used < usage.limit) {
    return {
      tone: 'accent',
      badge: PAYWALL_FREE_BADGE,
      title: copy.title,
      subtitle: copy.subtitle,
    };
  }

  return {
    tone: 'limit',
    badge: PAYWALL_LIMIT_BADGE,
    title: `Você já guardou\n${usage.used} ${usage.used === 1 ? 'item' : 'itens'} no cubbi`,
    subtitle: 'É o limite do plano gratuito. Libere espaço ilimitado e continue cadastrando.',
  };
}
