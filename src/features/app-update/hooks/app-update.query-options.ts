import { queryOptions } from '@tanstack/react-query';

import { appUpdateKeys } from '@/features/app-update/hooks/app-update.keys';
import { getAppVersion } from '@/features/app-update/services/apis';

export function appVersionQueryOptions(platform: string) {
  return queryOptions({
    queryKey: appUpdateKeys.version(),
    queryFn: getAppVersion,
    enabled: platform === 'android' || platform === 'ios',
    // O focusManager dos providers já acompanha a volta ao primeiro plano.
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: false,
  });
}
