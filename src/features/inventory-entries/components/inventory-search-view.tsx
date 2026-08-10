import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';

import { InventoryEntryCard } from '@/features/inventory-entries/components/inventory-entry-card';
import { useInventoryTreeEntriesQuery } from '@/features/inventory-entries/hooks/use-inventory-entries-query';
import { useInventoryQuery } from '@/features/inventories/hooks/use-inventory-query';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Chip } from '@/shared/components/ui/chip';
import { Screen } from '@/shared/components/ui/screen';
import { colors } from '@/shared/design/theme';

const maxRecentSearches = 6;

export function InventorySearchView({ inventoryId }: { inventoryId: string }) {
  const [search, setSearch] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const normalizedSearch = search.trim().toLocaleLowerCase('pt-BR');
  const inventoryQuery = useInventoryQuery(inventoryId);
  const entriesQuery = useInventoryTreeEntriesQuery(inventoryId, normalizedSearch.length > 0);
  const results = useMemo(() => {
    if (!normalizedSearch) {
      return [];
    }

    return (entriesQuery.data ?? []).filter((entry) =>
      `${entry.title} ${entry.description ?? ''}`
        .toLocaleLowerCase('pt-BR')
        .includes(normalizedSearch),
    );
  }, [entriesQuery.data, normalizedSearch]);

  function rememberSearch(): void {
    const term = search.trim();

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

  return (
    <Screen contentClassName="px-0" edges={['top', 'bottom', 'left', 'right']}>
      <FlatList
        contentContainerClassName="grow gap-3 px-6 pb-8"
        data={results}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        keyExtractor={(entry) => entry.id}
        renderItem={({ item }) => (
          <InventoryEntryCard
            entry={item}
            highlight={search.trim()}
            onPress={() => {
              rememberSearch();
              router.push(`/inventories/${inventoryId}/entries/${item.id}`);
            }}
          />
        )}
        ListHeaderComponent={
          <View className="gap-4 pb-1.5 pt-5">
            <View className="flex-row items-center gap-3">
              <View className="min-w-0 flex-1 flex-row items-center gap-2.5 rounded-input border-[1.5px] border-brand bg-white px-4 py-3.5">
                <AppIcon color={colors.brand} name="search" size={18} />
                <TextInput
                  autoFocus
                  accessibilityLabel={`Buscar em ${inventoryQuery.data.name}`}
                  className="min-w-0 flex-1 p-0 font-jakarta-semibold text-base text-ink"
                  placeholder="Buscar item ou local…"
                  placeholderTextColor={colors.subtle}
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
                    <AppIcon color={colors.muted} name="close" size={16} />
                  </Pressable>
                )}
              </View>
              <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.back()}>
                <Text className="font-jakarta-semibold text-[15px] text-brand">Cancelar</Text>
              </Pressable>
            </View>

            {normalizedSearch.length > 0 && !entriesQuery.isLoading && !entriesQuery.isError && (
              <Text className="font-jakarta text-[13px] text-muted">
                <Text className="font-jakarta-bold text-ink">{results.length}</Text>{' '}
                {results.length === 1 ? 'resultado' : 'resultados'} para “{search.trim()}”
              </Text>
            )}
          </View>
        }
        ListFooterComponent={
          recentSearches.length > 0 && normalizedSearch.length === 0 ? (
            <View className="items-center gap-2.5 px-10 py-7">
              <Text className="font-jakarta text-[13px] text-subtle">Buscas recentes</Text>
              <View className="flex-row flex-wrap justify-center gap-2">
                {recentSearches.map((term) => (
                  <Chip key={term} label={term} onPress={() => setSearch(term)} />
                ))}
              </View>
            </View>
          ) : null
        }
        ListEmptyComponent={
          normalizedSearch.length === 0 ? (
            <EmptyState
              description="Digite o nome ou a descrição do item que você quer encontrar."
              icon="search"
              title={`Buscar em ${inventoryQuery.data.name}`}
            />
          ) : entriesQuery.isLoading ? (
            <LoadingState label="Procurando em todos os locais..." />
          ) : entriesQuery.isError ? (
            <ErrorState error={entriesQuery.error} onRetry={() => void entriesQuery.refetch()} />
          ) : (
            <EmptyState
              description="Tente buscar outro nome ou uma parte da descrição."
              icon="search"
              title="Nada encontrado"
            />
          )
        }
      />
    </Screen>
  );
}
