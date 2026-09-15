export type SubscriptionStatus = 'active' | 'canceled' | 'grace-period' | 'inactive';

export type SubscriptionPlan = 'free' | 'pro';

export type SubscriptionLimits = {
  nodes: number;
  imagesPerNode: number;
};

export type SubscriptionUsage = {
  nodes: number;
};

export type Subscription = {
  plan: SubscriptionPlan;
  entitlementId: string;
  status: SubscriptionStatus;
  productId: string | null;
  store: string | null;
  expiresAt: string | null;
  willRenew: boolean;
  syncedAt: string | null;
  limits: SubscriptionLimits;
  usage: SubscriptionUsage;
};
