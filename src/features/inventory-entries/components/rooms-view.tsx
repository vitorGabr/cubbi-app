import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import { roomIconFor, roomTiltFor } from '@/features/inventory-entries/components/room-icon';
import { useInventoryEntriesQuery } from '@/features/inventory-entries/hooks/use-inventory-entries-query';
import { useInventoriesQuery } from '@/features/inventories/hooks/use-inventories-query';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Chip } from '@/shared/components/ui/chip';
import { Screen } from '@/shared/components/ui/screen';
import { colors } from '@/shared/design/theme';
import { classNames } from '@/shared/lib/class-names';

export function RoomsView() {
  const inventoriesQuery = useInventoriesQuery();
  const [selectedInventoryId, setSelectedInventoryId] = useState<string>();
  const inventories = inventoriesQuery.data ?? [];
  const inventory =
    inventories.find((candidate) => candidate.id === selectedInventoryId) ?? inventories[0];
  const entriesQuery = useInventoryEntriesQuery(inventory?.id ?? '', null);

  if (inventoriesQuery.isLoading || (inventory && entriesQuery.isLoading)) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <LoadingState label="Abrindo seus cômodos..." />
      </Screen>
    );
  }

  const error = inventoriesQuery.error ?? entriesQuery.error;

  if (error) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <ErrorState
          error={error}
          onRetry={() => void Promise.all([inventoriesQuery.refetch(), entriesQuery.refetch()])}
        />
      </Screen>
    );
  }

  if (!inventory) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <EmptyState
          actionLabel="Criar inventário"
          description="Crie um inventário antes de organizar seus cômodos."
          title="Nenhum cômodo ainda"
          onAction={() => router.push('/inventories/create')}
        />
      </Screen>
    );
  }

  const entries = entriesQuery.data ?? [];
  const rooms = entries.filter((entry) => entry.isContainer);

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <FlatList
        columnWrapperClassName="gap-3.5"
        contentContainerClassName="grow gap-3.5 px-6 pb-8"
        data={rooms}
        keyExtractor={(entry) => entry.id}
        numColumns={2}
        refreshing={entriesQuery.isRefetching}
        renderItem={({ item, index }) => (
          <Pressable
            accessibilityLabel={`Abrir ${item.title}`}
            accessibilityRole="button"
            className="min-h-36 flex-1 gap-3.5 rounded-tile border border-line-soft bg-white px-4.5 py-5 active:opacity-75"
            onPress={() => router.push(`/inventories/${inventory.id}/entries/${item.id}`)}>
            <View
              className={classNames(
                'h-12 w-12 items-center justify-center rounded-icon bg-brand-soft',
                roomTiltFor(index),
              )}>
              <AppIcon
                color={colors.brandStrong}
                name={roomIconFor(item.title, item.metadata)}
                size={24}
              />
            </View>
            <View>
              <Text className="font-jakarta-bold text-[17px] text-ink" numberOfLines={1}>
                {item.title}
              </Text>
              <Text className="mt-0.5 font-jakarta text-[13px] text-muted">
                {item.description || 'Toque para abrir'}
              </Text>
            </View>
          </Pressable>
        )}
        onRefresh={() => void entriesQuery.refetch()}
        ListHeaderComponent={
          <View className="gap-4 pb-2 pt-4">
            <View>
              <Text className="font-jakarta-extrabold text-[26px] leading-9 text-ink">Cômodos</Text>
              <Text className="mt-1 font-jakarta text-sm text-muted">
                {entries.length === 1 ? '1 item guardado' : `${entries.length} itens guardados`} em{' '}
                {rooms.length === 1 ? '1 cômodo' : `${rooms.length} cômodos`}
              </Text>
            </View>
            {inventories.length > 1 && (
              <FlatList
                horizontal
                contentContainerClassName="gap-2"
                data={inventories}
                keyExtractor={(item) => item.id}
                showsHorizontalScrollIndicator={false}
                renderItem={({ item }) => (
                  <Chip
                    accessibilityRole="radio"
                    label={item.name}
                    selected={item.id === inventory.id}
                    size="md"
                    onPress={() => setSelectedInventoryId(item.id)}
                  />
                )}
              />
            )}
          </View>
        }
        ListFooterComponent={
          rooms.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              className="min-h-36 w-[48%] gap-3.5 rounded-tile border-[1.5px] border-dashed border-line-strong bg-white px-4.5 py-5 active:opacity-75"
              onPress={() => router.push(`/inventories/${inventory.id}/entries/create`)}>
              <View className="h-12 w-12 items-center justify-center rounded-icon bg-surface-muted">
                <AppIcon color={colors.subtle} name="add" size={18} strokeWidth={2.5} />
              </View>
              <View>
                <Text className="font-jakarta-bold text-[17px] text-label">Novo cômodo</Text>
                <Text className="mt-0.5 font-jakarta text-[13px] text-subtle">adicionar</Text>
              </View>
            </Pressable>
          ) : null
        }
        ListEmptyComponent={
          <EmptyState
            actionLabel="Adicionar cômodo"
            description="Adicione um local que possa guardar outros itens."
            icon="location"
            title="Nenhum cômodo cadastrado"
            onAction={() => router.push(`/inventories/${inventory.id}/entries/create`)}
          />
        }
      />
    </Screen>
  );
}
