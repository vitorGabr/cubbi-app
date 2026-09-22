import { QueryClient } from '@tanstack/react-query';

import { PERSISTED_CACHE_MAX_AGE_MS } from '@/shared/lib/query-persist-policy';
import { ApiRequestError } from '@/shared/services/api-error';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: PERSISTED_CACHE_MAX_AGE_MS,
      refetchOnReconnect: true,
      retry: (failureCount, error) => {
        if (error instanceof ApiRequestError && error.statusCode > 0 && error.statusCode < 500) {
          return false;
        }

        return failureCount < 2;
      },
    },
    mutations: {
      networkMode: 'always',
      retry: false,
    },
  },
});
