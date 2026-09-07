import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { FlatList, Pressable, Text, View } from 'react-native';

import { ItemRow } from '@/features/nodes/components/item-row';
import { useNodeActions } from '@/features/nodes/components/node-actions-sheet';
import { useRecentNodesQuery, useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { isEnvironment } from '@/features/nodes/services/environment';
import { buildNodeIndex, nodeLocationLabel } from '@/features/nodes/services/node-location';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Card } from '@/shared/components/ui/card';
import { ListDivider } from '@/shared/components/ui/list-row';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { colors } from '@/shared/design/theme';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';

/** Teto do endpoint de recentes; acima disso a busca é o caminho. */
const FETCH_LIMIT = 100;

export default function AllItemsScreen() {
  const rootsQuery = useRootNodesQuery();
  const recentQuery = useRecentNodesQuery(FETCH_LIMIT);
  const { openNodeActions, nodeActionsSheet } = useNodeActions();
  const pullToRefresh = usePullToRefresh(() =>
    Promise.all([rootsQuery.refetch(), recentQuery.refetch()]),
  );

  const items = (recentQuery.data ?? []).filter((node) => !isEnvironment(node));
  const nodeIndex = buildNodeIndex(rootsQuery.data, recentQuery.data);

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <View className="px-5">
        <ScreenHeader
          subtitle={
            recentQuery.data
              ? `${items.length}${items.length >= FETCH_LIMIT ? '+' : ''} ${items.length === 1 ? 'item' : 'itens'}, do mais recente ao mais antigo`
              : undefined
          }
          title="Todos os itens"
        />
      </View>
      {recentQuery.isLoading ? (
        <LoadingState label="Carregando itens..." />
      ) : recentQuery.isError ? (
        <ErrorState error={recentQuery.error} onRetry={() => void recentQuery.refetch()} />
      ) : (
        <FlatList
          contentContainerClassName="grow px-5 pb-10 pt-2"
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
                onLongPress={() => openNodeActions(item)}
                onPress={() => router.push(`/nodes/${item.id}`)}
              />
            </Card>
          )}
          showsVerticalScrollIndicator={false}
          onRefresh={pullToRefresh.onRefresh}
          ListHeaderComponent={
            items.length > 0 ? (
              <Pressable
                accessibilityLabel="Buscar um item"
                accessibilityRole="search"
                className="mb-4 h-12 flex-row items-center gap-3 rounded-md bg-input px-4 active:bg-surface-tertiary"
                onPress={() => router.push('/search')}>
                <AppIcon color={colors.mutedForeground2} name="search" size={20} />
                <Text className="font-sans-medium text-[15px] text-muted-foreground-2">
                  Buscar um item...
                </Text>
              </Pressable>
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              actionIcon="add"
              actionLabel="Adicionar item"
              description="Toque em “Adicionar” para fotografar e guardar seu primeiro item."
              icon3d="caixa-aberta"
              title="Nenhum item ainda"
              onAction={() => router.push('/nodes/create')}
            />
          }
        />
      )}
      {nodeActionsSheet}
    </Screen>
  );
}
