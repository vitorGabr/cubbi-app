import { useQuery } from '@tanstack/react-query';

import { meQueryOptions } from '@/features/users/hooks/user.query-options';

export function useMeQuery() {
  return useQuery(meQueryOptions());
}
