export type SubscriptionStatus = 'active' | 'canceled' | 'grace-period' | 'inactive';

/** `pro` é o nome do contrato para o único plano pago: a assinatura mensal. */
export type SubscriptionPlan = 'free' | 'pro';

export type SubscriptionLimits = {
  /** Nome herdado do contrato: conta os nodes do topo, que o app chama de espaços. */
  inventories: number;
  nodes: number;
  imagesPerNode: number;
  storageBytes: number;
  semanticSearch: boolean;
};

export type SubscriptionUsage = {
  /** Mesmo nome do contrato de limites: quantos nodes do topo já existem. */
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
