import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { FlatList, View } from 'react-native';

import { EnvironmentHeader } from '@/features/nodes/components/environment-header';
import { ItemRow } from '@/features/nodes/components/item-row';
import { useEnvironmentActions } from '@/features/nodes/hooks/use-environment-actions';
import { useNodeActions } from '@/features/nodes/hooks/use-node-actions';
import { useNodeChildrenQuery, useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import type { Node, NodeListItem } from '@/features/nodes/types/node.types';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Button } from '@/shared/components/ui/button';
import { ListDivider } from '@/shared/components/ui/list-row';
import { Screen } from '@/shared/components/ui/screen';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';

export default function EnvironmentScreen() {
  const { 'environment-id': environmentId } = useLocalSearchParams<{ 'environment-id': string }>();
  const nodeQuery = useNodeQuery(environmentId);
  const childrenQuery = useNodeChildrenQuery(environmentId);
  const { openNodeActions, nodeActionsSheet } = useNodeActions();
  const { openEnvironmentActions, environmentActionsSheet } = useEnvironmentActions({
    onTrashed: () => router.back(),
  });
  const pullToRefresh = usePullToRefresh(() =>
    Promise.all([nodeQuery.refetch(), childrenQuery.refetch()]),
  );

  if (nodeQuery.isLoading) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <LoadingState label="Abrindo ambiente..." />
      </Screen>
    );
  }

  if (nodeQuery.isError || !nodeQuery.data) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <ErrorState error={nodeQuery.error} onRetry={() => void nodeQuery.refetch()} />
      </Screen>
    );
  }

  const environment = nodeQuery.data;
  const items = childrenQuery.data ?? [];

  function openCreateItem(): void {
    router.push({ pathname: '/nodes/create', params: { parentId: environmentId } });
  }

  function openSearchHere(): void {
    router.push({ pathname: '/search', params: { 'root-id': environmentId } });
  }

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <FlatList
        contentContainerClassName="grow px-5 pb-32"
        contentInsetAdjustmentBehavior="automatic"
        data={items}
        keyExtractor={(item) => item.id}
        refreshing={pullToRefresh.refreshing}
        ItemSeparatorComponent={ListDivider}
        renderItem={({ item }) => (
          <ItemRow
            node={item}
            subtitle={item.description ?? undefined}
            onLongPress={() => openNodeActions(item)}
            href={`/nodes/${item.id}`}
          />
        )}
        showsVerticalScrollIndicator={false}
        onRefresh={pullToRefresh.onRefresh}
        ListHeaderComponent={
          <EnvironmentHeader
            environment={environment}
            onMore={() => openEnvironmentActions(toListItem(environment))}
            onSearch={openSearchHere}
          />
        }
        ListEmptyComponent={
          childrenQuery.isLoading ? (
            <LoadingState label="Carregando itens..." />
          ) : childrenQuery.isError ? (
            <ErrorState error={childrenQuery.error} onRetry={() => void childrenQuery.refetch()} />
          ) : (
            <EmptyState
              description="Fotografe ou descreva o primeiro item guardado aqui."
              icon3d="caixa-aberta"
              title="Nada guardado ainda"
            />
          )
        }
      />

      <View className="absolute inset-x-5 bottom-6">
        <Button icon="add" label="Adicionar item" onPress={openCreateItem} />
      </View>

      {nodeActionsSheet}
      {environmentActionsSheet}
    </Screen>
  );
}

function toListItem(node: Node): NodeListItem {
  return { ...node, thumbnailUrl: null };
}
