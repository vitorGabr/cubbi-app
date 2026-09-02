export type SubscriptionStatus = 'active' | 'canceled' | 'grace-period' | 'inactive';

/** `pro` é o nome do contrato para o único plano pago: a assinatura mensal. */
export type SubscriptionPlan = 'free' | 'pro';

/**
 * O único teto do plano: `nodes` conta tudo que o usuário cadastrou — espaços, cômodos, caixas e
 * itens são nodes na árvore. Ao atingi-lo, criar itens e enviar fotos passam a ser bloqueados.
 */
export type SubscriptionLimits = {
  nodes: number;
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
