import { queryOptions } from '@tanstack/react-query';

import { subscriptionKeys } from '@/features/subscriptions/hooks/subscription.keys';
import { getSubscription } from '@/features/subscriptions/services/apis';
import {
  getRevenueCatSnapshot,
  hasRevenueCatApiKey,
} from '@/features/subscriptions/services/revenuecat';

export function subscriptionQueryOptions() {
  return queryOptions({
    queryKey: subscriptionKeys.current(),
    queryFn: getSubscription,
    staleTime: 60_000,
  });
}

export function revenueCatQueryOptions() {
  return queryOptions({
    queryKey: subscriptionKeys.revenueCat(),
    queryFn: getRevenueCatSnapshot,
    // Sem chave (ou na web) o SDK nativo nem existe; a tela mostra o aviso no lugar dos planos.
    enabled: hasRevenueCatApiKey(),
    // O `configureRevenueCat` roda no layout raiz: se a tela abrir antes disso, o SDK ainda não
    // tem singleton e a primeira chamada falha. O retry padrão cobre essa janela sem piscar erro.
    staleTime: 60_000,
  });
}
