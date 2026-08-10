import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Text, View } from 'react-native';

import { InventoryEntryCard } from '@/features/inventory-entries/components/inventory-entry-card';
import { useInventoryEntriesQuery } from '@/features/inventory-entries/hooks/use-inventory-entries-query';
import {
  useInventoryEntryPathQuery,
  useInventoryEntryQuery,
} from '@/features/inventory-entries/hooks/use-inventory-entry-query';
import { useMoveInventoryEntryMutation } from '@/features/inventory-entries/hooks/use-move-inventory-entry-mutation';
import { useInventoryQuery } from '@/features/inventories/hooks/use-inventory-query';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { colors } from '@/shared/design/theme';
import { getApiErrorMessage } from '@/shared/services/api-error';

type MoveInventoryEntryViewProps = {
  inventoryId: string;
  entryId: string;
};

export function MoveInventoryEntryView({ inventoryId, entryId }: MoveInventoryEntryViewProps) {
  const entryQuery = useInventoryEntryQuery(inventoryId, entryId);
  const inventoryQuery = useInventoryQuery(inventoryId);
  const [browseParentId, setBrowseParentId] = useState<string | null>(null);
  const destinationsQuery = useInventoryEntriesQuery(inventoryId, browseParentId);
  const browsePathQuery = useInventoryEntryPathQuery(inventoryId, browseParentId ?? '');
  const currentParentId = entryQuery.data?.parentId ?? null;
  const moveMutation = useMoveInventoryEntryMutation(inventoryId, entryId, currentParentId);

  if (
    entryQuery.isLoading ||
    inventoryQuery.isLoading ||
    destinationsQuery.isLoading ||
    (browseParentId !== null && browsePathQuery.isLoading)
  ) {
    return (
      <Screen>
        <LoadingState label="Carregando locais..." />
      </Screen>
    );
  }

  const error =
    entryQuery.error ?? inventoryQuery.error ?? destinationsQuery.error ?? browsePathQuery.error;

  if (error || !entryQuery.data || !inventoryQuery.data) {
    return (
      <Screen>
        <ErrorState
          error={error}
          onRetry={() =>
            void Promise.all([
              entryQuery.refetch(),
              inventoryQuery.refetch(),
              destinationsQuery.refetch(),
              ...(browseParentId !== null ? [browsePathQuery.refetch()] : []),
            ])
          }
        />
      </Screen>
    );
  }

  const destinations = (destinationsQuery.data ?? []).filter(
    (candidate) => candidate.isContainer && candidate.id !== entryId,
  );
  const browsePath = browsePathQuery.data ?? [];
  const destinationName = browseParentId
    ? (browsePath.at(-1)?.title ?? 'Local selecionado')
    : inventoryQuery.data.name;

  function goUp(): void {
    if (!browseParentId) {
      router.back();
      return;
    }

    setBrowseParentId(
      browsePath.length > 1 ? (browsePath[browsePath.length - 2]?.id ?? null) : null,
    );
  }

  async function moveHere(): Promise<void> {
    try {
      await moveMutation.mutateAsync(browseParentId);
      router.back();
    } catch (moveError) {
      Alert.alert('Não foi possível mover', getApiErrorMessage(moveError));
    }
  }

  return (
    <Screen contentClassName="px-0">
      <FlatList
        data={destinations}
        keyExtractor={(entry) => entry.id}
        contentContainerClassName="grow gap-3 px-6 pb-8"
        renderItem={({ item }) => (
          <InventoryEntryCard entry={item} onPress={() => setBrowseParentId(item.id)} />
        )}
        ListHeaderComponent={
          <View className="gap-4 pb-2">
            <ScreenHeader title="Mover para..." onBack={goUp} />
            <View className="rounded-tile border border-line-soft bg-white p-5">
              <Text className="font-jakarta-bold text-[13px] text-label">Destino atual</Text>
              <View className="mt-3 flex-row items-center gap-3.5">
                <View className="h-12 w-12 -rotate-4 items-center justify-center rounded-icon bg-brand-soft">
                  <AppIcon
                    color={colors.brandStrong}
                    name={browseParentId ? 'folder' : 'home'}
                    size={24}
                  />
                </View>
                <Text
                  className="min-w-0 flex-1 font-jakarta-bold text-[17px] text-ink"
                  numberOfLines={1}>
                  {destinationName}
                </Text>
              </View>
              <Button
                className="mt-4"
                disabled={browseParentId === currentParentId}
                label={
                  browseParentId === currentParentId ? 'Este já é o local atual' : 'Mover para aqui'
                }
                pending={moveMutation.isPending}
                size="md"
                onPress={() => void moveHere()}
              />
            </View>
            <Text className="font-jakarta-bold text-[13px] text-label">Abrir outro local</Text>
          </View>
        }
        ListEmptyComponent={
          <View className="items-center gap-3 py-10">
            <View className="h-14 w-14 -rotate-4 items-center justify-center rounded-icon bg-surface-muted">
              <AppIcon color={colors.subtle} name="folder" size={26} />
            </View>
            <Text className="text-center font-jakarta text-[13px] text-muted">
              Não há outras pastas dentro deste local.
            </Text>
          </View>
        }
      />
    </Screen>
  );
}
