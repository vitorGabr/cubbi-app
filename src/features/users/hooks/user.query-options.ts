import { queryOptions } from '@tanstack/react-query';

import { userKeys } from '@/features/users/hooks/user.keys';
import { getMe } from '@/features/users/services/apis';

export function meQueryOptions() {
  return queryOptions({
    queryKey: userKeys.me(),
    queryFn: getMe,

    staleTime: 5 * 60_000,
  });
}
