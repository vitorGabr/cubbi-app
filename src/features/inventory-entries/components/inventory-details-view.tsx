import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';

import { InventoryEntryCard } from '@/features/inventory-entries/components/inventory-entry-card';
import { useInventoryEntriesQuery } from '@/features/inventory-entries/hooks/use-inventory-entries-query';
import { inventoryEntryKindLabels } from '@/features/inventory-entries/components/inventory-entry-kind';
import { useInventoryQuery } from '@/features/inventories/hooks/use-inventory-query';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { colors, shadows } from '@/shared/design/theme';

export function InventoryDetailsView({ inventoryId }: { inventoryId: string }) {
  const inventoryQuery = useInventoryQuery(inventoryId);
  const entriesQuery = useInventoryEntriesQuery(inventoryId, null);
  const [search, setSearch] = useState('');
  const entries = useMemo(() => entriesQuery.data ?? [], [entriesQuery.data]);
  const filteredEntries = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('pt-BR');

    if (!term) {
      return entries;
    }

    return entries.filter((entry) =>
      [entry.title, entry.description ?? '', inventoryEntryKindLabels[entry.kind]]
        .join(' ')
        .toLocaleLowerCase('pt-BR')
        .includes(term),
    );
  }, [entries, search]);

  if (inventoryQuery.isLoading || entriesQuery.isLoading) {
    return (
      <Screen>
        <LoadingState label="Abrindo seu inventário..." />
      </Screen>
    );
  }

  const error = inventoryQuery.error ?? entriesQuery.error;

  if (error || !inventoryQuery.data) {
    return (
      <Screen>
        <ErrorState
          error={error}
          onRetry={() => void Promise.all([inventoryQuery.refetch(), entriesQuery.refetch()])}
        />
      </Screen>
    );
  }

  const inventory = inventoryQuery.data;

  return (
    <Screen contentClassName="px-0">
      <FlatList
        data={filteredEntries}
        keyExtractor={(entry) => entry.id}
        contentContainerClassName="grow gap-3 px-6 pb-28"
        refreshing={inventoryQuery.isRefetching || entriesQuery.isRefetching}
        onRefresh={() => void Promise.all([inventoryQuery.refetch(), entriesQuery.refetch()])}
        renderItem={({ item }) => (
          <InventoryEntryCard
            entry={item}
            onPress={() => router.push(`/inventories/${inventoryId}/entries/${item.id}`)}
          />
        )}
        ListHeaderComponent={
          <View className="gap-4 pb-2">
            <ScreenHeader
              title={inventory.name}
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
            <View className="flex-row items-center gap-2.5 rounded-input border border-line bg-white px-4 py-3.5">
              <AppIcon color={colors.subtle} name="search" size={18} />
              <TextInput
                accessibilityLabel="Buscar neste inventário"
                className="min-w-0 flex-1 p-0 font-jakarta text-[15px] text-ink"
                placeholder="Buscar item ou local…"
                placeholderTextColor={colors.subtle}
                value={search}
                onChangeText={setSearch}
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
            <Text className="font-jakarta-bold text-[13px] text-label">
              {search ? `${filteredEntries.length} resultado(s)` : 'Itens e locais'}
            </Text>
          </View>
        }
        ListEmptyComponent={
          search ? (
            <EmptyState
              icon="search"
              title="Nada encontrado"
              description="Tente buscar outro nome ou limpe a busca."
            />
          ) : (
            <EmptyState
              title="Nenhum item guardado aqui"
              description="Adicione um item, cômodo ou pasta para começar sua organização."
              actionLabel="Adicionar item"
              onAction={() => router.push(`/inventories/${inventoryId}/entries/create`)}
            />
          )
        }
      />
      {entries.length > 0 && (
        <Pressable
          accessibilityLabel="Adicionar item"
          accessibilityRole="button"
          className="absolute bottom-6 right-6 h-15 w-15 items-center justify-center rounded-full bg-brand active:opacity-80"
          style={{ boxShadow: shadows.brand }}
          onPress={() => router.push(`/inventories/${inventoryId}/entries/create`)}>
          <AppIcon color={colors.surface} name="add" size={24} strokeWidth={2.4} />
        </Pressable>
      )}
    </Screen>
  );
}
