import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { useInventoriesQuery } from '@/features/inventories/hooks/use-inventories-query';
import { useNodeActions } from '@/features/nodes/components/node-actions-sheet';
import { NodeCard } from '@/features/nodes/components/node-card';
import { NodesHomeSkeleton } from '@/features/nodes/components/nodes-home-skeleton';
import { useNodeChildrenQuery } from '@/features/nodes/hooks/use-node-query';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { BrandLogo } from '@/shared/components/ui/brand-logo';
import { Chip } from '@/shared/components/ui/chip';
import { Screen } from '@/shared/components/ui/screen';
import { colors, shadows } from '@/shared/design/theme';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';

export function NodesHomeView() {
  const { session } = useAuthSession();
  const inventoriesQuery = useInventoriesQuery();
  const [selectedInventoryId, setSelectedInventoryId] = useState<string>();
  const inventories = inventoriesQuery.data ?? [];
  const activeInventory =
    inventories.find((inventory) => inventory.id === selectedInventoryId) ?? inventories[0];
  const inventoryId = activeInventory?.id ?? '';
  const [selectedParentId, setSelectedParentId] = useState<string | null>(null);
  const topLevelQuery = useNodeChildrenQuery(inventoryId);
  // Sem `kind`, "local" é qualquer node do topo que já guarde alguma coisa.
  const places = (topLevelQuery.data ?? []).filter((node) => node.childrenCount > 0);
  const activeParentId = places.some((node) => node.id === selectedParentId)
    ? selectedParentId
    : null;
  const displayedQuery = useNodeChildrenQuery(activeParentId ?? inventoryId);
  const displayedNodes = displayedQuery.data ?? [];
  const { openNodeActions, nodeActionsSheet } = useNodeActions();
  const pullToRefresh = usePullToRefresh(() =>
    Promise.all([topLevelQuery.refetch(), displayedQuery.refetch()]),
  );
  const firstName = session?.user.name?.split(' ')[0] || 'você';
  const initial = session?.user.name?.trim().charAt(0).toUpperCase() || '?';

  function openCreateNode(): void {
    router.push({
      pathname: '/nodes/create',
      params: { parentId: activeParentId ?? inventoryId },
    });
  }

  if (inventoriesQuery.isLoading) {
    return (
      <Screen contentClassName="px-0" edges={['top', 'left', 'right', 'bottom']}>
        <NodesHomeSkeleton />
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

  if (topLevelQuery.isLoading || displayedQuery.isLoading) {
    return (
      <Screen contentClassName="px-0" edges={['top', 'left', 'right', 'bottom']}>
        <NodesHomeSkeleton />
      </Screen>
    );
  }

  const error = topLevelQuery.error ?? displayedQuery.error;

  if (error) {
    return (
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <ErrorState
          error={error}
          onRetry={() => void Promise.all([topLevelQuery.refetch(), displayedQuery.refetch()])}
        />
      </Screen>
    );
  }

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <FlatList
        contentContainerClassName="grow gap-3 px-6 pb-28"
        data={displayedNodes}
        keyExtractor={(node) => node.id}
        refreshing={pullToRefresh.refreshing}
        renderItem={({ item }) => (
          <NodeCard
            node={item}
            onLongPress={() => openNodeActions(item)}
            onPress={() => router.push(`/nodes/${item.id}`)}
          />
        )}
        onRefresh={pullToRefresh.onRefresh}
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
                    label={item.title}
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
              className="flex-row items-center gap-2.5 rounded-md border border-border bg-white px-4 py-3.5 active:opacity-75"
              onPress={() =>
                router.push({
                  pathname: '/search',
                  params: { 'inventory-id': inventoryId },
                })
              }>
              <AppIcon color={colors.mutedForeground3} name="search" size={18} />
              <Text className="min-w-0 flex-1 font-sans text-[15px] text-muted-foreground-3">
                Buscar item ou local…
              </Text>
            </Pressable>

            <FlatList
              horizontal
              contentContainerClassName="gap-2"
              data={[
                { id: null, title: 'Todos' },
                ...places.map(({ id, title }) => ({ id, title })),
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
            onAction={openCreateNode}
          />
        }
      />

      {displayedNodes.length > 0 && (
        <Pressable
          accessibilityLabel="Adicionar item"
          accessibilityRole="button"
          className="absolute bottom-6 right-6 h-15 w-15 items-center justify-center rounded-full bg-primary active:opacity-80"
          style={{ boxShadow: shadows.primary }}
          onPress={openCreateNode}>
          <AppIcon color={colors.primaryForeground} name="add" size={24} strokeWidth={2.4} />
        </Pressable>
      )}

      {nodeActionsSheet}
    </Screen>
  );
}

function HomeGreeting({ firstName, initial }: { firstName: string; initial: string }) {
  return (
    <View className="flex-row items-center justify-between pt-1.5">
      <View className="min-w-0 flex-1">
        <Text className="font-sans text-sm text-muted-foreground-2">Olá, {firstName} 👋</Text>
        <View className="flex-row items-center gap-2">
          <Text className="font-sans-extrabold text-[26px] leading-9 text-foreground">
            Meus Itens
          </Text>
          <View className="-rotate-6">
            <BrandLogo size={20} />
          </View>
        </View>
      </View>
      <Pressable
        accessibilityLabel="Abrir perfil"
        accessibilityRole="button"
        className="h-11 w-11 items-center justify-center rounded-full bg-accent active:opacity-70"
        onPress={() => router.push('/settings')}>
        <Text className="font-sans-bold text-base text-primary">{initial}</Text>
      </Pressable>
    </View>
  );
}
