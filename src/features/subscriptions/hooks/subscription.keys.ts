export const subscriptionKeys = {
  all: ['subscription'] as const,
  current: () => [...subscriptionKeys.all, 'current'] as const,
  revenueCat: () => [...subscriptionKeys.all, 'revenuecat'] as const,
};
