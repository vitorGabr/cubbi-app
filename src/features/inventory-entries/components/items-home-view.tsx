import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { InventoryEntryCard } from '@/features/inventory-entries/components/inventory-entry-card';
import { ItemsHomeSkeleton } from '@/features/inventory-entries/components/items-home-skeleton';
import { useInventoryEntriesQuery } from '@/features/inventory-entries/hooks/use-inventory-entries-query';
import { useInventoriesQuery } from '@/features/inventories/hooks/use-inventories-query';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { BrandLogo } from '@/shared/components/ui/brand-logo';
import { Chip } from '@/shared/components/ui/chip';
import { Screen } from '@/shared/components/ui/screen';
import { colors, shadows } from '@/shared/design/theme';

export function ItemsHomeView() {
  const { session } = useAuthSession();
  const inventoriesQuery = useInventoriesQuery();
  const [selectedInventoryId, setSelectedInventoryId] = useState<string>();
  const inventories = inventoriesQuery.data ?? [];
  const activeInventory =
    inventories.find((inventory) => inventory.id === selectedInventoryId) ?? inventories[0];
  const inventoryId = activeInventory?.id ?? '';
  const [selectedParentId, setSelectedParentId] = useState<string | null>(null);
  const rootEntriesQuery = useInventoryEntriesQuery(inventoryId, null);
  const rootContainers = (rootEntriesQuery.data ?? []).filter((entry) => entry.isContainer);
  const activeParentId = rootContainers.some((entry) => entry.id === selectedParentId)
    ? selectedParentId
    : null;
  const displayedEntriesQuery = useInventoryEntriesQuery(inventoryId, activeParentId);
  const displayedEntries = displayedEntriesQuery.data ?? [];
  const firstName = session?.user.name?.split(' ')[0] || 'você';
  const initial = session?.user.name?.trim().charAt(0).toUpperCase() || '?';

  function openCreateEntry(): void {
    router.push({
      pathname: '/inventories/[inventory-id]/entries/create',
      params: {
        'inventory-id': inventoryId,
        ...(activeParentId ? { parentId: activeParentId } : {}),
      },
    });
  }

  if (inventoriesQuery.isLoading) {
    return (
      <Screen contentClassName="px-0" edges={['top', 'left', 'right', 'bottom']}>
        <ItemsHomeSkeleton />
      </Screen>
    );
  }

  if (inventoriesQuery.isError) {
    return (
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <ErrorState
          error={inventoriesQuery.error}
          onRetry={() => void inventoriesQuery.refetch()}
        />
      </Screen>
    );
  }

  if (!activeInventory) {
    return (
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <HomeGreeting firstName={firstName} initial={initial} />
        <EmptyState
          actionLabel="Criar inventário"
          description="Antes de guardar itens, conte para o Onde Tá qual espaço você quer organizar."
          title="Crie seu primeiro inventário"
          onAction={() => router.push('/inventories/create')}
        />
      </Screen>
    );
  }

  if (rootEntriesQuery.isLoading || displayedEntriesQuery.isLoading) {
    return (
      <Screen contentClassName="px-0" edges={['top', 'left', 'right', 'bottom']}>
        <ItemsHomeSkeleton />
      </Screen>
    );
  }

  const error = rootEntriesQuery.error ?? displayedEntriesQuery.error;

  if (error) {
    return (
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <ErrorState
          error={error}
          onRetry={() =>
            void Promise.all([rootEntriesQuery.refetch(), displayedEntriesQuery.refetch()])
          }
        />
      </Screen>
    );
  }

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <FlatList
        contentContainerClassName="grow gap-3 px-6 pb-28"
        data={displayedEntries}
        keyExtractor={(entry) => entry.id}
        refreshing={displayedEntriesQuery.isRefetching}
        renderItem={({ item }) => (
          <InventoryEntryCard
            entry={item}
            onPress={() => router.push(`/inventories/${inventoryId}/entries/${item.id}`)}
          />
        )}
        onRefresh={() =>
          void Promise.all([rootEntriesQuery.refetch(), displayedEntriesQuery.refetch()])
        }
        ListHeaderComponent={
          <View className="gap-4.5 pb-1.5">
            <HomeGreeting firstName={firstName} initial={initial} />

            {inventories.length > 1 && (
              <FlatList
                horizontal
                contentContainerClassName="gap-2"
                data={inventories}
                keyExtractor={(inventory) => inventory.id}
                showsHorizontalScrollIndicator={false}
                renderItem={({ item }) => (
                  <Chip
                    accessibilityRole="radio"
                    label={item.name}
                    selected={item.id === inventoryId}
                    size="md"
                    onPress={() => {
                      setSelectedInventoryId(item.id);
                      setSelectedParentId(null);
                    }}
                  />
                )}
              />
            )}

            <Pressable
              accessibilityLabel="Buscar item ou local"
              accessibilityRole="button"
              className="flex-row items-center gap-2.5 rounded-input border border-line bg-white px-4 py-3.5 active:opacity-75"
              onPress={() =>
                router.push({
                  pathname: './search',
                  params: { 'inventory-id': inventoryId },
                })
              }>
              <AppIcon color={colors.subtle} name="search" size={18} />
              <Text className="min-w-0 flex-1 font-jakarta text-[15px] text-subtle">
                Buscar item ou local…
              </Text>
            </Pressable>

            <FlatList
              horizontal
              contentContainerClassName="gap-2"
              data={[
                { id: null, title: 'Todos' },
                ...rootContainers.map((entry) => ({ id: entry.id, title: entry.title })),
              ]}
              keyExtractor={(item) => item.id ?? 'all'}
              showsHorizontalScrollIndicator={false}
              renderItem={({ item }) => (
                <Chip
                  accessibilityRole="radio"
                  label={item.title}
                  selected={activeParentId === item.id}
                  onPress={() => setSelectedParentId(item.id)}
                />
              )}
            />
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            actionLabel="Adicionar item"
            description="Adicione o primeiro item e nunca mais esqueça onde ele está."
            title="Nenhum item guardado aqui"
            onAction={openCreateEntry}
          />
        }
      />

      {displayedEntries.length > 0 && (
        <Pressable
          accessibilityLabel="Adicionar item"
          accessibilityRole="button"
          className="absolute bottom-6 right-6 h-15 w-15 items-center justify-center rounded-full bg-brand active:opacity-80"
          style={{ boxShadow: shadows.brand }}
          onPress={openCreateEntry}>
          <AppIcon color={colors.surface} name="add" size={24} strokeWidth={2.4} />
        </Pressable>
      )}
    </Screen>
  );
}

function HomeGreeting({ firstName, initial }: { firstName: string; initial: string }) {
  return (
    <View className="flex-row items-center justify-between pt-1.5">
      <View className="min-w-0 flex-1">
        <Text className="font-jakarta text-sm text-muted">Olá, {firstName} 👋</Text>
        <View className="flex-row items-center gap-2">
          <Text className="font-jakarta-extrabold text-[26px] leading-9 text-ink">Meus Itens</Text>
          <View className="-rotate-6">
            <BrandLogo size={20} />
          </View>
        </View>
      </View>
      <Pressable
        accessibilityLabel="Abrir perfil"
        accessibilityRole="button"
        className="h-11 w-11 items-center justify-center rounded-full bg-brand-soft active:opacity-70"
        onPress={() => router.push('/settings')}>
        <Text className="font-jakarta-bold text-base text-brand">{initial}</Text>
      </Pressable>
    </View>
  );
}
