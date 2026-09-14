import type { Subscription } from '@/features/subscriptions/types/subscription.types';

export const FREE_IMAGES_PER_NODE = 1;
export const PREMIUM_IMAGES_PER_NODE = 10;

export type PlanAccess = {
  isPremium: boolean;
  imagesPerNode: number;
};

export type PhotoSlot = 'available' | 'premium-required' | 'limit-reached';

export function resolvePlanAccess(state: {
  hasActiveEntitlement: boolean;
  server: Subscription | undefined;
}): PlanAccess {
  const serverIsPremium = state.server?.plan === 'pro';

  if (state.hasActiveEntitlement && !serverIsPremium) {
    return { isPremium: true, imagesPerNode: PREMIUM_IMAGES_PER_NODE };
  }

  return {
    isPremium: serverIsPremium,
    imagesPerNode: state.server?.limits.imagesPerNode ?? FREE_IMAGES_PER_NODE,
  };
}

export function photoSlotFor(photoCount: number, access: PlanAccess): PhotoSlot {
  if (photoCount < access.imagesPerNode) {
    return 'available';
  }

  return access.isPremium ? 'limit-reached' : 'premium-required';
}
