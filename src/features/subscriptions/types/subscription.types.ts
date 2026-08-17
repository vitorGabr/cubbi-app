export type SubscriptionStatus = 'active' | 'canceled' | 'grace-period' | 'inactive';

export type SubscriptionPlan = 'free' | 'pro';

export type SubscriptionLimits = {
  inventories: number;
  nodes: number;
  imagesPerNode: number;
  storageBytes: number;
  semanticSearch: boolean;
};

export type SubscriptionUsage = {
  inventories: number;
  nodes: number;
  images: number;
  storageBytes: number;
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
