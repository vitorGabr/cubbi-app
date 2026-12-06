import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';

import { CreateEnvironmentRow } from '@/features/nodes/components/create-environment-row';
import { useEnvironmentActions } from '@/features/nodes/hooks/use-environment-actions';
import { EnvironmentRow } from '@/features/nodes/components/environment-row';
import { useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { itemCountLabel } from '@/features/nodes/services/environment';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { CenteredInView } from '@/shared/components/feedback/centered-in-view';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { OfflineState } from '@/shared/components/feedback/offline-state';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';

export default function EnvironmentsScreen() {
  const { t } = useTranslation(['nodes', 'common']);
  const rootsQuery = useRootNodesQuery();
  const { environmentMenu, environmentActionsSheet } = useEnvironmentActions();
  const pullToRefresh = usePullToRefresh(() => rootsQuery.refetch());
  const environments = rootsQuery.data ?? [];
  const totalItems = environments.reduce((sum, node) => sum + node.childrenCount, 0);

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <FlatList
        contentContainerClassName="grow gap-1 px-5 pb-10"
        contentInsetAdjustmentBehavior="automatic"
        data={environments}
        keyExtractor={(node) => node.id}
        refreshing={pullToRefresh.refreshing}
        renderItem={({ item }) => <EnvironmentRow node={item} menu={environmentMenu(item)} />}
        showsVerticalScrollIndicator={false}
        onRefresh={pullToRefresh.onRefresh}
        ListHeaderComponent={
          <View className="pb-2">
            <ScreenHeader
              subtitle={
                rootsQuery.data
                  ? `${t('nodes:environments.environmentCount', { count: environments.length })} · ${itemCountLabel(totalItems)}`
                  : undefined
              }
              title={t('nodes:environments.listTitle')}
            />
          </View>
        }
        ListFooterComponent={
          environments.length > 0 ? (
            <CreateEnvironmentRow className="mt-2" onPress={openCreateEnvironment} />
          ) : undefined
        }
        ListEmptyComponent={
          <CenteredInView>
            {isFirstLoad(rootsQuery) ? (
              <LoadingState label={t('nodes:environments.loading')} />
            ) : isWaitingForNetwork(rootsQuery) ? (
              <OfflineState />
            ) : rootsQuery.isError ? (
              <ErrorState error={rootsQuery.error} onRetry={() => void rootsQuery.refetch()} />
            ) : (
              <EmptyState
                actionIcon="add"
                actionLabel={t('nodes:environments.create')}
                description={t('nodes:environments.emptyDescription')}
                illustration="caixa-vazia"
                title={t('nodes:environments.emptyTitle')}
                onAction={openCreateEnvironment}
              />
            )}
          </CenteredInView>
        }
      />

      {environmentActionsSheet}
    </Screen>
  );
}

function openCreateEnvironment(): void {
  router.push('/environments/new');
}
