import {
  FREE_IMAGES_PER_NODE,
  PREMIUM_IMAGES_PER_NODE,
} from '@/features/subscriptions/services/plan-access';
import { isUnlimited } from '@/features/subscriptions/services/subscription-summary';
import type { Subscription } from '@/features/subscriptions/types/subscription.types';
import { t } from '@/shared/i18n/translate';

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

type PaywallBenefit = 'items' | 'environments' | 'photos' | 'cancel';

const DEFAULT_BENEFITS: PaywallBenefit[] = ['items', 'environments', 'photos', 'cancel'];
const PHOTO_BENEFITS: PaywallBenefit[] = ['photos', 'items', 'environments', 'cancel'];

function benefitLabels(order: PaywallBenefit[]): string[] {
  const benefits = t('subscriptions:copy.benefits', { returnObjects: true });

  return order.map((benefit) => benefits[benefit]);
}

export function getPaywallBenefits(): string[] {
  return benefitLabels(DEFAULT_BENEFITS);
}

export function getPaywallCopy(
  reason: string | undefined,
  freeLimitLabel: string | null,
): PaywallCopy {
  if (reason === 'photos') {
    return {
      title: t('subscriptions:copy.photos.title', { premiumPhotos: PREMIUM_IMAGES_PER_NODE }),
      subtitle: t('subscriptions:copy.photos.subtitle', {
        freePhotos: FREE_IMAGES_PER_NODE,
        premiumPhotos: PREMIUM_IMAGES_PER_NODE,
      }),
      benefits: benefitLabels(PHOTO_BENEFITS),
    };
  }

  return {
    title: t('subscriptions:copy.items.title'),
    subtitle: freeLimitLabel
      ? t('subscriptions:copy.items.subtitleWithLimit', { limit: freeLimitLabel })
      : t('subscriptions:copy.items.subtitle'),
    benefits: getPaywallBenefits(),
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
      badge: t('subscriptions:copy.badges.free'),
      title: copy.title,
      subtitle: copy.subtitle,
    };
  }

  return {
    tone: 'limit',
    badge: t('subscriptions:copy.badges.limit'),
    title: t('subscriptions:copy.limitReached.title', { count: usage.used }),
    subtitle: t('subscriptions:copy.limitReached.subtitle'),
  };
}
