import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, Text, View } from 'react-native';

import { ItemRow } from '@/features/nodes/components/item-row';
import { useNodeActions } from '@/features/nodes/hooks/use-node-actions';
import { useRecentNodesQuery, useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { isEnvironment } from '@/features/nodes/services/environment';
import { buildNodeIndex, nodeLocationLabel } from '@/features/nodes/services/node-location';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { CenteredInView } from '@/shared/components/feedback/centered-in-view';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { OfflineState } from '@/shared/components/feedback/offline-state';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';
import { Card } from '@/shared/components/ui/card';
import { ListDivider } from '@/shared/components/ui/list-row';
import { NavIcon } from '@/shared/components/ui/nav-icon';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';

const SEARCH_ICON_SIZE = 32;

const FETCH_LIMIT = 100;

export default function AllItemsScreen() {
  const { t } = useTranslation(['nodes', 'common']);
  const rootsQuery = useRootNodesQuery();
  const recentQuery = useRecentNodesQuery(FETCH_LIMIT);
  const { nodeMenu, nodeActionsSheet } = useNodeActions();
  const pullToRefresh = usePullToRefresh(() =>
    Promise.all([rootsQuery.refetch(), recentQuery.refetch()]),
  );

  const items = (recentQuery.data ?? []).filter((node) => !isEnvironment(node));
  const nodeIndex = buildNodeIndex(rootsQuery.data, recentQuery.data);

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <FlatList
        contentContainerClassName="grow px-5 pb-10"
        contentInsetAdjustmentBehavior="automatic"
        data={items}
        keyExtractor={(node) => node.id}
        refreshing={pullToRefresh.refreshing}
        renderItem={({ item, index }) => (
          <Card
            className={
              index === 0
                ? 'rounded-b-none'
                : index === items.length - 1
                  ? 'rounded-t-none'
                  : 'rounded-none'
            }
            variant="outlined">
            {index > 0 ? <ListDivider /> : null}
            <ItemRow
              node={item}
              subtitle={nodeLocationLabel(item, nodeIndex)}
              menu={nodeMenu(item)}
              href={`/nodes/${item.id}`}
            />
          </Card>
        )}
        showsVerticalScrollIndicator={false}
        onRefresh={pullToRefresh.onRefresh}
        ListHeaderComponent={
          <View className="gap-2 pb-4">
            <ScreenHeader
              subtitle={
                recentQuery.data
                  ? t('nodes:items.countSubtitle', {
                      count: items.length,
                      plus: items.length >= FETCH_LIMIT ? '+' : '',
                    })
                  : undefined
              }
              title={t('nodes:items.allTitle')}
            />
            {items.length > 0 ? (
              <Pressable
                accessibilityLabel={t('nodes:home.searchLabel')}
                accessibilityRole="search"
                className="h-12 flex-row items-center gap-3 rounded-md bg-input px-4 active:bg-surface-tertiary"
                onPress={() => router.push('/search')}>
                <NavIcon
                  name="search"
                  size={SEARCH_ICON_SIZE}
                  tintColorClassName="accent-muted-foreground-2"
                />
                <Text className="font-sans-medium text-subhead text-muted-foreground-2">
                  {t('nodes:home.searchPlaceholder')}
                </Text>
              </Pressable>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <CenteredInView>
            {isFirstLoad(recentQuery) ? (
              <LoadingState label={t('nodes:items.loading')} />
            ) : isWaitingForNetwork(recentQuery) ? (
              <OfflineState />
            ) : recentQuery.isError ? (
              <ErrorState error={recentQuery.error} onRetry={() => void recentQuery.refetch()} />
            ) : (
              <EmptyState
                actionIcon="add"
                actionLabel={t('nodes:items.addItem')}
                description={t('nodes:items.emptyDescription')}
                illustration="caixa-vazia"
                title={t('nodes:items.emptyTitle')}
                onAction={() => router.push('/nodes/create')}
              />
            )}
          </CenteredInView>
        }
      />
      {nodeActionsSheet}
    </Screen>
  );
}
