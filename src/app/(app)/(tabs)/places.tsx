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
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { cn } from '@/shared/lib/cn';

/**
 * Sem `kind`/`isContainer`, um node passa a representar um espaço na interface
 * quando guarda ao menos um filho direto.
 */
export default function PlacesScreen() {
  const inventoriesQuery = useInventoriesQuery();
  const [selectedInventoryId, setSelectedInventoryId] = useState<string>();
  const inventories = inventoriesQuery.data ?? [];
  const inventory =
    inventories.find((candidate) => candidate.id === selectedInventoryId) ?? inventories[0];
  const placesQuery = useNodeChildrenQuery(inventory?.id ?? '');
  const { openNodeActions, nodeActionsSheet } = useNodeActions();
  const pullToRefresh = usePullToRefresh(() => placesQuery.refetch());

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

  const places = (placesQuery.data ?? []).filter((node) => node.childrenCount > 0);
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
                Locais
              </Text>
              <Text className="mt-1 font-sans text-sm text-muted-foreground-2">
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
              className="min-h-36 w-[48%] gap-3.5 rounded-xl border-[1.5px] border-dashed border-border-strong bg-white px-4.5 py-5 active:opacity-75"
              onPress={openCreatePlace}>
              <View className="h-12 w-12 items-center justify-center rounded-sm bg-muted">
                <AppIcon color={colors.mutedForeground3} name="add" size={18} strokeWidth={2.5} />
              </View>
              <View>
                <Text className="font-sans-bold text-[17px] text-muted-foreground">Novo local</Text>
                <Text className="mt-0.5 font-sans text-[13px] text-muted-foreground-3">
                  adicionar
                </Text>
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
