import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import { useInventoriesQuery } from '@/features/inventories/hooks/use-inventories-query';
import { useNodeActions } from '@/features/nodes/components/node-actions-sheet';
import { nodeContentsLabel, nodeIconFor, nodeTiltFor } from '@/features/nodes/components/node-icon';
import { useNodeChildrenQuery } from '@/features/nodes/hooks/use-node-query';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Chip } from '@/shared/components/ui/chip';
import { Screen } from '@/shared/components/ui/screen';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

/**
 * Grade com o primeiro nível de cada inventário. Sem `kind`/`isContainer`, não
 * há mais filtro por "pasta": todo node do topo é um lugar em potencial.
 */
export function PlacesView() {
  const inventoriesQuery = useInventoriesQuery();
  const [selectedInventoryId, setSelectedInventoryId] = useState<string>();
  const inventories = inventoriesQuery.data ?? [];
  const inventory =
    inventories.find((candidate) => candidate.id === selectedInventoryId) ?? inventories[0];
  const placesQuery = useNodeChildrenQuery(inventory?.id ?? '');
  const { openNodeActions, nodeActionsSheet } = useNodeActions();

  if (inventoriesQuery.isLoading || (inventory && placesQuery.isLoading)) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <LoadingState label="Abrindo seus locais..." />
      </Screen>
    );
  }

  const error = inventoriesQuery.error ?? placesQuery.error;

  if (error) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <ErrorState
          error={error}
          onRetry={() => void Promise.all([inventoriesQuery.refetch(), placesQuery.refetch()])}
        />
      </Screen>
    );
  }

  if (!inventory) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <EmptyState
          actionLabel="Criar inventário"
          description="Crie um inventário antes de organizar seus locais."
          title="Nenhum local ainda"
          onAction={() => router.push('/inventories/create')}
        />
      </Screen>
    );
  }

  const places = placesQuery.data ?? [];
  const storedCount = places.reduce((total, place) => total + place.childrenCount, 0);

  function openCreatePlace(): void {
    router.push({ pathname: '/nodes/create', params: { parentId: inventory?.id ?? '' } });
  }

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <FlatList
        columnWrapperClassName="gap-3.5"
        contentContainerClassName="grow gap-3.5 px-6 pb-8"
        data={places}
        keyExtractor={(place) => place.id}
        numColumns={2}
        refreshing={placesQuery.isRefetching}
        renderItem={({ item, index }) => (
          <Pressable
            accessibilityHint="Segure para ver mais opções"
            accessibilityLabel={`Abrir ${item.title}`}
            accessibilityRole="button"
            className="min-h-36 flex-1 gap-3.5 rounded-tile border border-line-soft bg-white px-4.5 py-5 active:opacity-75"
            delayLongPress={300}
            onLongPress={() => openNodeActions(item)}
            onPress={() => router.push(`/nodes/${item.id}`)}>
            <View
              className={cn(
                'h-12 w-12 items-center justify-center rounded-icon bg-brand-soft',
                nodeTiltFor(index),
              )}>
              <AppIcon
                color={colors.brandStrong}
                name={nodeIconFor(item.title, item.metadata, item.childrenCount)}
                size={24}
              />
            </View>
            <View>
              <Text className="font-jakarta-bold text-[17px] text-ink" numberOfLines={1}>
                {item.title}
              </Text>
              <Text className="mt-0.5 font-jakarta text-[13px] text-muted" numberOfLines={1}>
                {item.description || nodeContentsLabel(item.childrenCount)}
              </Text>
            </View>
          </Pressable>
        )}
        onRefresh={() => void placesQuery.refetch()}
        ListHeaderComponent={
          <View className="gap-4 pb-2 pt-4">
            <View>
              <Text className="font-jakarta-extrabold text-[26px] leading-9 text-ink">Locais</Text>
              <Text className="mt-1 font-jakarta text-sm text-muted">
                {places.length === 1 ? '1 local' : `${places.length} locais`} guardando{' '}
                {storedCount === 1 ? '1 item' : `${storedCount} itens`}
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
                    label={item.title}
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
          places.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              className="min-h-36 w-[48%] gap-3.5 rounded-tile border-[1.5px] border-dashed border-line-strong bg-white px-4.5 py-5 active:opacity-75"
              onPress={openCreatePlace}>
              <View className="h-12 w-12 items-center justify-center rounded-icon bg-surface-muted">
                <AppIcon color={colors.subtle} name="add" size={18} strokeWidth={2.5} />
              </View>
              <View>
                <Text className="font-jakarta-bold text-[17px] text-label">Novo local</Text>
                <Text className="mt-0.5 font-jakarta text-[13px] text-subtle">adicionar</Text>
              </View>
            </Pressable>
          ) : null
        }
        ListEmptyComponent={
          <EmptyState
            actionLabel="Adicionar local"
            description="Crie um cômodo, armário ou caixa para começar a guardar itens dentro."
            icon="folder"
            title="Nenhum local cadastrado"
            onAction={openCreatePlace}
          />
        }
      />

      {nodeActionsSheet}
    </Screen>
  );
}
