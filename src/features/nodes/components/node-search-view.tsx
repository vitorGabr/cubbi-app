import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';

import { useNodeActions } from '@/features/nodes/components/node-actions-sheet';
import { NodeCard } from '@/features/nodes/components/node-card';
import { useNodeQuery, useNodeSearchQuery } from '@/features/nodes/hooks/use-node-query';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Chip } from '@/shared/components/ui/chip';
import { Screen } from '@/shared/components/ui/screen';
import { centeredTextStyle, colors } from '@/shared/design/theme';
import { useDebouncedValue } from '@/shared/hooks/use-debounced-value';

const maxRecentSearches = 6;
/** Limite de `q` no servidor. */
const maxSearchLength = 200;

export function NodeSearchView({ inventoryId }: { inventoryId: string }) {
  const [search, setSearch] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const term = search.trim().slice(0, maxSearchLength);
  const debouncedTerm = useDebouncedValue(term);
  const inventoryQuery = useNodeQuery(inventoryId);
  const searchQuery = useNodeSearchQuery(inventoryId, debouncedTerm);
  const { openNodeActions, nodeActionsSheet } = useNodeActions();
  const results = term.length > 0 ? (searchQuery.data?.data ?? []) : [];
  const total = searchQuery.data?.meta.total ?? 0;
  // Enquanto o debounce não dispara, os resultados na tela são do termo anterior.
  const isSearching = term.length > 0 && (term !== debouncedTerm || searchQuery.isFetching);

  function rememberSearch(): void {
    if (!term) {
      return;
    }

    setRecentSearches((previous) =>
      [
        term,
        ...previous.filter(
          (item) => item.toLocaleLowerCase('pt-BR') !== term.toLocaleLowerCase('pt-BR'),
        ),
      ].slice(0, maxRecentSearches),
    );
  }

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

  if (inventoryQuery.isLoading) {
    return (
      <Screen edges={['top', 'bottom', 'left', 'right']}>
        <LoadingState label="Preparando a busca..." />
      </Screen>
    );
  }

  if (inventoryQuery.isError || !inventoryQuery.data) {
    return (
      <Screen edges={['top', 'bottom', 'left', 'right']}>
        <ErrorState error={inventoryQuery.error} onRetry={() => void inventoryQuery.refetch()} />
      </Screen>
    );
  }

  const inventoryTitle = inventoryQuery.data.title;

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
            highlight={term}
            onLongPress={() => openNodeActions(item)}
            onPress={() => {
              rememberSearch();
              router.push(`/nodes/${item.id}`);
            }}
          />
        )}
        ListHeaderComponent={
          <View className="gap-4 pb-1.5 pt-5">
            <View className="flex-row items-center gap-3">
              <View className="min-w-0 flex-1 flex-row items-center gap-2.5 rounded-md border-[1.5px] border-primary bg-white px-4 py-3.5">
                <AppIcon color={colors.primary} name="search" size={18} />
                <TextInput
                  autoFocus
                  accessibilityLabel={`Buscar em ${inventoryTitle}`}
                  className="min-w-0 flex-1 p-0 font-sans-semibold text-base text-foreground"
                  placeholder="Buscar item ou local…"
                  placeholderTextColor={colors.mutedForeground3}
                  style={centeredTextStyle}
                  returnKeyType="search"
                  value={search}
                  onChangeText={setSearch}
                  onSubmitEditing={rememberSearch}
                />
                {search.length > 0 && (
                  <Pressable
                    accessibilityLabel="Limpar busca"
                    hitSlop={8}
                    onPress={() => setSearch('')}>
                    <AppIcon color={colors.mutedForeground2} name="close" size={16} />
                  </Pressable>
                )}
              </View>
              <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.back()}>
                <Text className="font-sans-semibold text-[15px] text-primary">Cancelar</Text>
              </Pressable>
            </View>

            {term.length > 0 && !isSearching && !searchQuery.isError && (
              <Text className="font-sans text-[13px] text-muted-foreground-2">
                <Text className="font-sans-bold text-foreground">{total}</Text>{' '}
                {total === 1 ? 'resultado' : 'resultados'} para “{term}”
                {total > results.length ? ` · exibindo ${results.length}` : ''}
              </Text>
            )}
          </View>
        }
        ListFooterComponent={
          recentSearches.length > 0 && term.length === 0 ? (
            <View className="items-center gap-2.5 px-10 py-7">
              <Text className="font-sans text-[13px] text-muted-foreground-3">Buscas recentes</Text>
              <View className="flex-row flex-wrap justify-center gap-2">
                {recentSearches.map((recent) => (
                  <Chip key={recent} label={recent} onPress={() => setSearch(recent)} />
                ))}
              </View>
            </View>
          ) : null
        }
        ListEmptyComponent={
          term.length === 0 ? (
            <EmptyState
              description="Digite o nome ou a descrição do item que você quer encontrar."
              icon="search"
              title={`Buscar em ${inventoryTitle}`}
            />
          ) : isSearching ? (
            <LoadingState label="Procurando em todos os locais..." />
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
