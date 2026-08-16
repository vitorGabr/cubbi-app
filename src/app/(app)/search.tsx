import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';

import { useNodeActions } from '@/features/nodes/components/node-actions-sheet';
import { NodeCard } from '@/features/nodes/components/node-card';
import {
  NodeSearchInput,
  type NodeSearchState,
} from '@/features/nodes/components/node-search-input';
import { nodeSearchQueryOptions } from '@/features/nodes/hooks/node.query-options';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { Screen } from '@/shared/components/ui/screen';

export default function NodeSearchScreen() {
  const params = useLocalSearchParams<{ 'inventory-id'?: string }>();
  const inventoryId = params['inventory-id'] ?? '';
  const [search, setSearch] = useState<NodeSearchState>({ status: 'settled', query: '' });
  const queryValue = search.status === 'settled' ? search.query : '';
  const searchQuery = useQuery(nodeSearchQueryOptions(inventoryId, queryValue));
  const { openNodeActions, nodeActionsSheet } = useNodeActions();
  const isSearching =
    search.status === 'typing' || (queryValue.length > 0 && searchQuery.isPending);
  const results = isSearching ? [] : (searchQuery.data?.data ?? []);
  const total = searchQuery.data?.meta.total ?? 0;

  if (!inventoryId) {
    return (
      <Screen edges={['top', 'bottom', 'left', 'right']}>
        <EmptyState
          actionLabel="Voltar"
          description="Volte para a tela de itens e inicie a busca novamente."
          icon="search"
          title="Inventário não informado"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  return (
    <Screen contentClassName="px-0" edges={['top', 'bottom', 'left', 'right']}>
      <FlatList
        contentContainerClassName="grow gap-3 px-6 pb-8"
        data={results}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        keyExtractor={(node) => node.id}
        renderItem={({ item }) => (
          <NodeCard
            node={item}
            highlight={queryValue}
            onLongPress={() => openNodeActions(item)}
            onPress={() => router.push(`/nodes/${item.id}`)}
          />
        )}
        ListHeaderComponent={
          <View className="gap-4 pb-1.5 pt-5">
            <NodeSearchInput
              accessibilityLabel="Buscar itens e locais"
              onCancel={() => router.back()}
              onSearchChange={setSearch}
            />

            {queryValue.length > 0 && !isSearching && !searchQuery.isError && (
              <Text className="font-sans text-[13px] text-muted-foreground-2">
                <Text className="font-sans-bold text-foreground">{total}</Text>{' '}
                {total === 1 ? 'resultado' : 'resultados'} para “{queryValue}”
                {total > results.length ? ` · exibindo ${results.length}` : ''}
              </Text>
            )}
          </View>
        }
        ListEmptyComponent={
          isSearching ? (
            <LoadingState label="Procurando em todos os locais..." />
          ) : queryValue.length === 0 ? (
            <EmptyState
              description="Digite o nome ou a descrição do item que você quer encontrar."
              icon="search"
              title="Buscar no inventário"
            />
          ) : searchQuery.isError ? (
            <ErrorState error={searchQuery.error} onRetry={() => void searchQuery.refetch()} />
          ) : (
            <EmptyState
              description="Tente buscar outro nome ou uma parte da descrição."
              icon="search"
              title="Nada encontrado"
            />
          )
        }
      />

      {nodeActionsSheet}
    </Screen>
  );
}
