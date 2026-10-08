import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { OfflineState } from '@/shared/components/feedback/offline-state';
import { Screen } from '@/shared/components/ui/screen';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';

type QueryGateProps<Data> = {
  query: UseQueryResult<Data>;
  waitFor?: readonly UseQueryResult<unknown>[];
  header?: ReactNode;
  background?: 'default' | 'inset';
  children: (data: Data) => ReactNode;
};

export function QueryGate<Data>({
  query,
  waitFor = [],
  header,
  background,
  children,
}: QueryGateProps<Data>) {
  function placeholder(content: ReactNode) {
    return (
      <Screen background={background}>
        {header}
        {content}
      </Screen>
    );
  }

  if (isWaitingForNetwork(query)) {
    return placeholder(<OfflineState />);
  }

  if (isFirstLoad(query) || waitFor.some((entry) => isFirstLoad(entry))) {
    return placeholder(<LoadingState />);
  }

  if (query.isError || query.data === undefined) {
    return placeholder(<ErrorState error={query.error} onRetry={() => void query.refetch()} />);
  }

  return children(query.data);
}
