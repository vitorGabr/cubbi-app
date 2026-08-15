import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';

import { useNodeActions } from '@/features/nodes/components/node-actions-sheet';
import { NodeCard } from '@/features/nodes/components/node-card';
import { useNodeChildrenQuery, useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { colors, shadows } from '@/shared/design/theme';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';

export default function InventoryDetailsScreen() {
  const params = useLocalSearchParams<{ 'inventory-id': string }>();
  const inventoryId = params['inventory-id'];
  const inventoryQuery = useNodeQuery(inventoryId);
  const childrenQuery = useNodeChildrenQuery(inventoryId);
  const [search, setSearch] = useState('');
  const { openNodeActions, nodeActionsSheet } = useNodeActions();
  const pullToRefresh = usePullToRefresh(() =>
    Promise.all([inventoryQuery.refetch(), childrenQuery.refetch()]),
  );
  const nodes = childrenQuery.data ?? [];
  const term = search.trim().toLocaleLowerCase('pt-BR');
  const filteredNodes = term
    ? nodes.filter((node) =>
        [node.title, node.description ?? ''].join(' ').toLocaleLowerCase('pt-BR').includes(term),
      )
    : nodes;

  if (inventoryQuery.isLoading || childrenQuery.isLoading) {
    return (
      <Screen>
        <LoadingState label="Abrindo seu inventário..." />
      </Screen>
    );
  }

  const error = inventoryQuery.error ?? childrenQuery.error;

  if (error || !inventoryQuery.data) {
    return (
      <Screen>
        <ErrorState
          error={error}
          onRetry={() => void Promise.all([inventoryQuery.refetch(), childrenQuery.refetch()])}
        />
      </Screen>
    );
  }

  const inventory = inventoryQuery.data;

  function openCreateNode(): void {
    router.push({ pathname: '/nodes/create', params: { parentId: inventoryId } });
  }

  return (
    <Screen contentClassName="px-0">
      <FlatList
        data={filteredNodes}
        keyExtractor={(node) => node.id}
        contentContainerClassName="grow gap-3 px-6 pb-28"
        refreshing={pullToRefresh.refreshing}
        onRefresh={pullToRefresh.onRefresh}
        renderItem={({ item }) => (
          <NodeCard
            node={item}
            onLongPress={() => openNodeActions(item)}
            onPress={() => router.push(`/nodes/${item.id}`)}
          />
        )}
        ListHeaderComponent={
          <View className="gap-4 pb-2">
            <ScreenHeader
              title={inventory.title}
              subtitle={inventory.description ?? 'Seu inventário'}
              right={
                <Pressable
                  accessibilityLabel="Editar inventário"
                  accessibilityRole="button"
                  className="h-10 w-10 items-center justify-center rounded-full border border-border bg-white active:opacity-70"
                  onPress={() => router.push(`/inventories/${inventoryId}/edit`)}>
                  <AppIcon color={colors.accentForeground} name="edit" size={18} />
                </Pressable>
              }
            />
            <Pressable
              accessibilityLabel="Buscar em todo o inventário"
              accessibilityRole="button"
              className="flex-row items-center gap-2.5 rounded-md border border-border bg-white px-4 py-3.5 active:opacity-75"
              onPress={() =>
                router.push({ pathname: '/search', params: { 'inventory-id': inventoryId } })
              }>
              <AppIcon color={colors.mutedForeground3} name="search" size={18} />
              <Text className="min-w-0 flex-1 font-sans text-[15px] text-muted-foreground-3">
                Buscar em todo o inventário…
              </Text>
            </Pressable>
            <View className="flex-row items-center gap-2.5 rounded-md border border-border bg-white px-4 py-3.5">
              <AppIcon color={colors.mutedForeground3} name="category" size={18} />
              <TextInput
                accessibilityLabel="Filtrar os itens deste nível"
                className="min-w-0 flex-1 p-0 font-sans text-[15px] text-foreground"
                placeholder="Filtrar este nível…"
                placeholderTextColor={colors.mutedForeground3}
                value={search}
                onChangeText={setSearch}
              />
              {search.length > 0 && (
                <Pressable
                  accessibilityLabel="Limpar filtro"
                  hitSlop={8}
                  onPress={() => setSearch('')}>
                  <AppIcon color={colors.mutedForeground2} name="close" size={16} />
                </Pressable>
              )}
            </View>
            <Text className="font-sans-bold text-[13px] text-muted-foreground">
              {search ? `${filteredNodes.length} resultado(s)` : 'Guardado aqui'}
            </Text>
          </View>
        }
        ListEmptyComponent={
          search ? (
            <EmptyState
              icon="search"
              title="Nada encontrado"
              description="Tente filtrar por outro nome ou limpe o campo."
            />
          ) : (
            <EmptyState
              title="Nenhum item guardado aqui"
              description="Adicione o primeiro item ou local para começar sua organização."
              actionLabel="Adicionar item"
              onAction={openCreateNode}
            />
          )
        }
      />
      {nodes.length > 0 && (
        <Pressable
          accessibilityLabel="Adicionar item"
          accessibilityRole="button"
          className="absolute bottom-6 right-6 h-15 w-15 items-center justify-center rounded-full bg-primary active:opacity-80"
          style={{ boxShadow: shadows.primary }}
          onPress={openCreateNode}>
          <AppIcon color={colors.primaryForeground} name="add" size={24} strokeWidth={2.4} />
        </Pressable>
      )}

      {nodeActionsSheet}
    </Screen>
  );
}
