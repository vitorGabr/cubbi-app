import { QueryClient } from '@tanstack/react-query';

import { ApiRequestError } from '@/shared/services/api-error';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 24 * 60 * 60_000,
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
