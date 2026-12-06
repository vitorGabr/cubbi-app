import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';

import { EnvironmentHeader } from '@/features/nodes/components/environment-header';
import { ItemRow } from '@/features/nodes/components/item-row';
import { useEnvironmentActions } from '@/features/nodes/hooks/use-environment-actions';
import { useNodeActions } from '@/features/nodes/hooks/use-node-actions';
import { useNodeChildrenQuery, useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import { nodeRowSubtitle } from '@/features/nodes/services/environment';
import type { Node, NodeListItem } from '@/features/nodes/types/node.types';
import { openPhotoCatalog } from '@/features/photo-catalog/services/open-photo-catalog';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { CenteredInView } from '@/shared/components/feedback/centered-in-view';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { OfflineState } from '@/shared/components/feedback/offline-state';
import { Button } from '@/shared/components/ui/button';
import { ListDivider } from '@/shared/components/ui/list-row';
import { Screen } from '@/shared/components/ui/screen';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';

export default function EnvironmentScreen() {
  const { t } = useTranslation(['nodes', 'catalog', 'common']);
  const { 'environment-id': environmentId } = useLocalSearchParams<{ 'environment-id': string }>();
  const nodeQuery = useNodeQuery(environmentId);
  const childrenQuery = useNodeChildrenQuery(environmentId);
  const { nodeMenu, nodeActionsSheet } = useNodeActions();
  const { environmentMenu, environmentActionsSheet } = useEnvironmentActions({
    onDeleted: () => router.back(),
  });
  const pullToRefresh = usePullToRefresh(() =>
    Promise.all([nodeQuery.refetch(), childrenQuery.refetch()]),
  );

  if (isWaitingForNetwork(nodeQuery)) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <OfflineState />
      </Screen>
    );
  }

  if (isFirstLoad(nodeQuery)) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <LoadingState label={t('nodes:environments.opening')} />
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
            subtitle={nodeRowSubtitle(item)}
            menu={nodeMenu(item)}
            href={`/nodes/${item.id}`}
          />
        )}
        showsVerticalScrollIndicator={false}
        onRefresh={pullToRefresh.onRefresh}
        ListHeaderComponent={
          <EnvironmentHeader
            environment={environment}
            menu={environmentMenu(toListItem(environment))}
            onSearch={openSearchHere}
          />
        }
        ListEmptyComponent={
          <CenteredInView>
            {isFirstLoad(childrenQuery) ? (
              <LoadingState label={t('nodes:environments.loadingItems')} />
            ) : isWaitingForNetwork(childrenQuery) ? (
              <OfflineState />
            ) : childrenQuery.isError ? (
              <ErrorState
                error={childrenQuery.error}
                onRetry={() => void childrenQuery.refetch()}
              />
            ) : (
              <EmptyState
                description={t('nodes:environments.detail.emptyDescription')}
                illustration="caixa-vazia"
                title={t('nodes:environments.detail.emptyTitle')}
              />
            )}
          </CenteredInView>
        }
      />

      <View className="absolute inset-x-5 bottom-6 flex-row gap-3">
        <Button
          className="flex-1"
          icon="add"
          label={t('nodes:environments.detail.addItem')}
          onPress={openCreateItem}
        />
        <Button
          accessibilityLabel={t('catalog:entry')}
          icon="camera"
          label={t('catalog:quickAction')}
          variant="secondary"
          onPress={() =>
            openPhotoCatalog({ id: environment.id, title: environment.title, parentId: null })
          }
        />
      </View>

      {nodeActionsSheet}
      {environmentActionsSheet}
    </Screen>
  );
}

function toListItem(node: Node): NodeListItem {
  return { ...node, thumbnailUrl: null, ancestors: [] };
}
