import { queryOptions } from '@tanstack/react-query';

import { appUpdateKeys } from '@/features/app-update/hooks/app-update.keys';
import { getAppVersion } from '@/features/app-update/services/apis';

export function appVersionQueryOptions() {
  return queryOptions({
    queryKey: appUpdateKeys.version(),
    queryFn: getAppVersion,
    staleTime: 0,
    retry: false,
  });
}
