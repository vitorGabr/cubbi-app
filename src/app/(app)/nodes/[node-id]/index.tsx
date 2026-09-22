import { useLocalSearchParams } from 'expo-router';

import { ItemDetails } from '@/features/nodes/components/item-details';
import { NodeDetailsSkeleton } from '@/features/nodes/components/node-details-skeleton';
import { useNodeDetailsQuery } from '@/features/nodes/hooks/use-node-query';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { OfflineState } from '@/shared/components/feedback/offline-state';
import { Screen } from '@/shared/components/ui/screen';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';

export default function NodeDetailsScreen() {
  const { 'node-id': nodeId } = useLocalSearchParams<{ 'node-id': string }>();
  const detailsQuery = useNodeDetailsQuery(nodeId);
  const pullToRefresh = usePullToRefresh(() => detailsQuery.refetch());

  if (isWaitingForNetwork(detailsQuery)) {
    return (
      <Screen>
        <OfflineState />
      </Screen>
    );
  }

  if (isFirstLoad(detailsQuery)) {
    return (
      <Screen contentClassName="px-0" edges={['left', 'right']}>
        <NodeDetailsSkeleton />
      </Screen>
    );
  }

  if (detailsQuery.isError || !detailsQuery.data) {
    return (
      <Screen>
        <ErrorState error={detailsQuery.error} onRetry={() => void detailsQuery.refetch()} />
      </Screen>
    );
  }

  return <ItemDetails details={detailsQuery.data} onRefresh={pullToRefresh.onRefresh} />;
}
