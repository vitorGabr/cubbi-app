import { router } from 'expo-router';
import { FlatList, Pressable, Text, View } from 'react-native';

import { useNodeActions } from '@/features/nodes/components/node-actions-sheet';
import { nodeContentsLabel, nodeIconFor, nodeTiltFor } from '@/features/nodes/components/node-icon';
import { useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Screen } from '@/shared/components/ui/screen';
import { colors } from '@/shared/design/theme';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { cn } from '@/shared/lib/cn';

/**
 * Lista tudo que está no topo da árvore, sem separar espaço de item: como criar item sem espaço é
 * permitido, filtrar por `childrenCount > 0` (o `onlyFolders` da API) esconderia justamente os
 * itens soltos. O `nodeIconFor` continua diferenciando os dois no ícone de cada card.
 */
export default function PlacesScreen() {
  const rootsQuery = useRootNodesQuery();
  const { openNodeActions, nodeActionsSheet } = useNodeActions();
  const pullToRefresh = usePullToRefresh(() => rootsQuery.refetch());

  if (rootsQuery.isLoading) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <LoadingState label="Abrindo seus locais..." />
      </Screen>
    );
  }

  if (rootsQuery.isError) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <ErrorState error={rootsQuery.error} onRetry={() => void rootsQuery.refetch()} />
      </Screen>
    );
  }

  const nodes = rootsQuery.data ?? [];

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <FlatList
        columnWrapperClassName="gap-3.5"
        contentContainerClassName="grow gap-3.5 px-6 pb-8"
        data={nodes}
        keyExtractor={(node) => node.id}
        numColumns={2}
        refreshing={pullToRefresh.refreshing}
        renderItem={({ item, index }) => (
          <Pressable
            accessibilityHint="Segure para ver mais opções"
            accessibilityLabel={`Abrir ${item.title}`}
            accessibilityRole="button"
            className="min-h-36 flex-1 gap-3.5 rounded-xl border border-border-soft bg-white px-4.5 py-5 active:opacity-75"
            delayLongPress={300}
            onLongPress={() => openNodeActions(item)}
            onPress={() => router.push(`/nodes/${item.id}`)}>
            <View
              className={cn(
                'h-12 w-12 items-center justify-center rounded-sm bg-accent',
                nodeTiltFor(index),
              )}>
              <AppIcon
                color={colors.accentForeground}
                name={nodeIconFor(item.childrenCount)}
                size={24}
              />
            </View>
            <View>
              <Text className="font-sans-bold text-[17px] text-foreground" numberOfLines={1}>
                {item.title}
              </Text>
              <Text
                className="mt-0.5 font-sans text-[13px] text-muted-foreground-2"
                numberOfLines={1}>
                {item.description || nodeContentsLabel(item.childrenCount)}
              </Text>
            </View>
          </Pressable>
        )}
        onRefresh={pullToRefresh.onRefresh}
        ListHeaderComponent={
          <View className="gap-4 pb-2 pt-4">
            <View>
              <Text className="font-sans-extrabold text-[26px] leading-9 text-foreground">
                Tudo
              </Text>
              <Text className="mt-1 font-sans text-sm text-muted-foreground-2">
                {nodes.length === 1 ? '1 item' : `${nodes.length} itens`} no topo
              </Text>
            </View>
          </View>
        }
        ListFooterComponent={
          nodes.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              className="min-h-36 w-[48%] gap-3.5 rounded-xl border-[1.5px] border-dashed border-border-strong bg-white px-4.5 py-5 active:opacity-75"
              onPress={openCreateNode}>
              <View className="h-12 w-12 items-center justify-center rounded-sm bg-muted">
                <AppIcon color={colors.mutedForeground3} name="add" size={18} strokeWidth={2.5} />
              </View>
              <View>
                <Text className="font-sans-bold text-[17px] text-muted-foreground">Novo item</Text>
                <Text className="mt-0.5 font-sans text-[13px] text-muted-foreground-3">
                  adicionar
                </Text>
              </View>
            </Pressable>
          ) : null
        }
        ListEmptyComponent={
          <EmptyState
            actionLabel="Adicionar item"
            description="Cadastre um item ou crie um cômodo, armário ou caixa para guardar coisas dentro."
            icon="category"
            title="Nada cadastrado ainda"
            onAction={openCreateNode}
          />
        }
      />

      {nodeActionsSheet}
    </Screen>
  );
}

/** Sem `parentId` o node nasce no topo — é este nível que a tela lista. */
function openCreateNode(): void {
  router.push('/nodes/create');
}
