import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import type { Share } from '@/features/sharing/types/share.types';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { OfflineState } from '@/shared/components/feedback/offline-state';
import { Screen } from '@/shared/components/ui/screen';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';

type ShareDetailGateProps = {
  query: UseQueryResult<Share>;
  children: (share: Share) => ReactNode;
};

export function ShareDetailGate({ query, children }: ShareDetailGateProps) {
  if (isWaitingForNetwork(query)) {
    return (
      <Screen>
        <OfflineState />
      </Screen>
    );
  }

  if (isFirstLoad(query)) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  if (query.isError || !query.data) {
    return (
      <Screen>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Screen>
    );
  }

  return children(query.data);
}
