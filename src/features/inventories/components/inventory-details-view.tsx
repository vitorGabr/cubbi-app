import { router } from 'expo-router';
import { useMemo, useState } from 'react';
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

/** Um inventário é o node raiz: a tela lista os filhos diretos dele. */
export function InventoryDetailsView({ inventoryId }: { inventoryId: string }) {
  const inventoryQuery = useNodeQuery(inventoryId);
  const childrenQuery = useNodeChildrenQuery(inventoryId);
  const [search, setSearch] = useState('');
  const { openNodeActions, nodeActionsSheet } = useNodeActions();
  const nodes = useMemo(() => childrenQuery.data ?? [], [childrenQuery.data]);
  const filteredNodes = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('pt-BR');

    if (!term) {
      return nodes;
    }

    return nodes.filter((node) =>
      [node.title, node.description ?? ''].join(' ').toLocaleLowerCase('pt-BR').includes(term),
    );
  }, [nodes, search]);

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
        refreshing={inventoryQuery.isRefetching || childrenQuery.isRefetching}
        onRefresh={() => void Promise.all([inventoryQuery.refetch(), childrenQuery.refetch()])}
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
                  className="h-10 w-10 items-center justify-center rounded-full border border-line bg-white active:opacity-70"
                  onPress={() => router.push(`/inventories/${inventoryId}/edit`)}>
                  <AppIcon color={colors.brandStrong} name="edit" size={18} />
                </Pressable>
              }
            />
            <Pressable
              accessibilityLabel="Buscar em todo o inventário"
              accessibilityRole="button"
              className="flex-row items-center gap-2.5 rounded-input border border-line bg-white px-4 py-3.5 active:opacity-75"
              onPress={() =>
                router.push({ pathname: '/search', params: { 'inventory-id': inventoryId } })
              }>
              <AppIcon color={colors.subtle} name="search" size={18} />
              <Text className="min-w-0 flex-1 font-jakarta text-[15px] text-subtle">
                Buscar em todo o inventário…
              </Text>
            </Pressable>
            <View className="flex-row items-center gap-2.5 rounded-input border border-line bg-white px-4 py-3.5">
              <AppIcon color={colors.subtle} name="category" size={18} />
              <TextInput
                accessibilityLabel="Filtrar os itens deste nível"
                className="min-w-0 flex-1 p-0 font-jakarta text-[15px] text-ink"
                placeholder="Filtrar este nível…"
                placeholderTextColor={colors.subtle}
                value={search}
                onChangeText={setSearch}
              />
              {search.length > 0 && (
                <Pressable
                  accessibilityLabel="Limpar filtro"
                  hitSlop={8}
                  onPress={() => setSearch('')}>
                  <AppIcon color={colors.muted} name="close" size={16} />
                </Pressable>
              )}
            </View>
            <Text className="font-jakarta-bold text-[13px] text-label">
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
          className="absolute bottom-6 right-6 h-15 w-15 items-center justify-center rounded-full bg-brand active:opacity-80"
          style={{ boxShadow: shadows.brand }}
          onPress={openCreateNode}>
          <AppIcon color={colors.surface} name="add" size={24} strokeWidth={2.4} />
        </Pressable>
      )}

      {nodeActionsSheet}
    </Screen>
  );
}
