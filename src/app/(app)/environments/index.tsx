import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { FlatList, View } from 'react-native';

import { CreateEnvironmentRow } from '@/features/nodes/components/create-environment-row';
import { useEnvironmentActions } from '@/features/nodes/components/environment-actions-sheet';
import { EnvironmentRow } from '@/features/nodes/components/environment-row';
import { useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { itemCountLabel } from '@/features/nodes/services/environment';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';

export default function EnvironmentsScreen() {
  const rootsQuery = useRootNodesQuery();
  const { openEnvironmentActions, environmentActionsSheet } = useEnvironmentActions();
  const pullToRefresh = usePullToRefresh(() => rootsQuery.refetch());
  const environments = rootsQuery.data ?? [];
  const totalItems = environments.reduce((sum, node) => sum + node.childrenCount, 0);

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <View className="px-5">
        <ScreenHeader
          subtitle={
            rootsQuery.data
              ? `${environments.length} ${environments.length === 1 ? 'ambiente' : 'ambientes'} · ${itemCountLabel(totalItems)}`
              : undefined
          }
          title="Meus ambientes"
        />
      </View>

      {rootsQuery.isLoading ? (
        <LoadingState label="Carregando ambientes..." />
      ) : rootsQuery.isError ? (
        <ErrorState error={rootsQuery.error} onRetry={() => void rootsQuery.refetch()} />
      ) : (
        <FlatList
          contentContainerClassName="grow gap-1 px-5 pb-10 pt-2"
          data={environments}
          keyExtractor={(node) => node.id}
          refreshing={pullToRefresh.refreshing}
          renderItem={({ item }) => (
            <EnvironmentRow
              node={item}
              onLongPress={() => openEnvironmentActions(item)}
              onPress={() => router.push(`/environments/${item.id}`)}
            />
          )}
          showsVerticalScrollIndicator={false}
          onRefresh={pullToRefresh.onRefresh}
          ListFooterComponent={
            environments.length > 0 ? (
              <CreateEnvironmentRow className="mt-2" onPress={openCreateEnvironment} />
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              actionIcon="add"
              actionLabel="Criar ambiente"
              description="Ambientes são os lugares da sua casa: Quarto, Cozinha, Garagem. Crie o primeiro."
              icon3d="caixa-aberta"
              title="Nenhum ambiente ainda"
              onAction={openCreateEnvironment}
            />
          }
        />
      )}

      {environmentActionsSheet}
    </Screen>
  );
}

function openCreateEnvironment(): void {
  router.push('/environments/new');
}
