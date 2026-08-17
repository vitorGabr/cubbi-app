import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { useInventoriesQuery } from '@/features/inventories/hooks/use-inventories-query';
import { NodesHomeHeader } from '@/features/nodes/components/nodes-home-header';
import { NodesHomePlacesSection } from '@/features/nodes/components/nodes-home-places-section';
import { NodesHomeRecentSection } from '@/features/nodes/components/nodes-home-recent-section';
import { NodesHomeSkeleton } from '@/features/nodes/components/nodes-home-skeleton';
import { NodesHomeUnlocatedCard } from '@/features/nodes/components/nodes-home-unlocated-card';
import {
  useNodeChildrenQuery,
  useNodeDescendantsQuery,
} from '@/features/nodes/hooks/use-node-query';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Chip } from '@/shared/components/ui/chip';
import { Screen } from '@/shared/components/ui/screen';
import { colors, shadows } from '@/shared/design/theme';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';

export default function HomeScreen() {
  const { session } = useAuthSession();
  const inventoriesQuery = useInventoriesQuery();
  const [selectedInventoryId, setSelectedInventoryId] = useState<string>();
  const inventories = inventoriesQuery.data ?? [];
  const inventory =
    inventories.find((candidate) => candidate.id === selectedInventoryId) ?? inventories[0];
  const inventoryId = inventory?.id ?? '';
  const topLevelQuery = useNodeChildrenQuery(inventoryId);
  const descendantsQuery = useNodeDescendantsQuery(inventoryId);
  const pullToRefresh = usePullToRefresh(() =>
    Promise.all([inventoriesQuery.refetch(), topLevelQuery.refetch(), descendantsQuery.refetch()]),
  );
  const firstName = session?.user.name?.trim().split(/\s+/)[0] || 'você';
  const initial = session?.user.name?.trim().charAt(0).toUpperCase() || '?';

  if (inventoriesQuery.isLoading) {
    return <NodesHomeSkeleton />;
  }

  if (inventoriesQuery.isError) {
    return (
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <StatusBar style="dark" />
        <ErrorState
          error={inventoriesQuery.error}
          onRetry={() => void inventoriesQuery.refetch()}
        />
      </Screen>
    );
  }

  if (!inventory) {
    return (
      <Screen className="bg-foreground" contentClassName="px-0" edges={['top', 'left', 'right']}>
        <StatusBar style="light" />
        <NodesHomeHeader
          firstName={firstName}
          folderCount={0}
          initial={initial}
          itemCount={0}
          placeCount={0}
          onOpenProfile={() => router.push('/settings')}
        />
        <View className="flex-1 bg-background px-6 pt-10">
          <EmptyState
            actionLabel="Criar inventário"
            description="Antes de guardar itens, conte para o Onde Tá qual espaço você quer organizar."
            title="Crie seu primeiro inventário"
            onAction={() => router.push('/inventories/create')}
          />
        </View>
      </Screen>
    );
  }

  if (topLevelQuery.isLoading || descendantsQuery.isLoading) {
    return <NodesHomeSkeleton />;
  }

  const error = topLevelQuery.error ?? descendantsQuery.error;

  if (error) {
    return (
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <StatusBar style="dark" />
        <ErrorState
          error={error}
          onRetry={() => void Promise.all([topLevelQuery.refetch(), descendantsQuery.refetch()])}
        />
      </Screen>
    );
  }

  const topLevelNodes = topLevelQuery.data ?? [];
  const allNodes = descendantsQuery.data ?? topLevelNodes;
  const itemCount = allNodes.filter((node) => node.childrenCount === 0).length;
  const folderCount = allNodes.filter(
    (node) => node.parentId !== inventoryId && node.childrenCount > 0,
  ).length;
  const unlocatedItems = topLevelNodes.filter((node) => node.childrenCount === 0);
  const recentItems = sortedNodes(
    allNodes.filter((node) => node.childrenCount === 0),
    (left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt),
  ).slice(0, 6);
  const frequentPlaces = sortedNodes(
    topLevelNodes,
    (left, right) => right.childrenCount - left.childrenCount,
  ).slice(0, 4);
  const parentTitles = new Map([
    [inventory.id, inventory.title],
    ...allNodes.map((node) => [node.id, node.title] as const),
  ]);
  const recentEntries = recentItems.map((node) => ({
    node,
    location: parentTitles.get(node.parentId ?? '') ?? 'Sem local',
  }));

  function openCreateNode(): void {
    router.push({
      pathname: '/nodes/create',
      params: { parentId: inventoryId },
    });
  }

  function openSearch(): void {
    router.push({
      pathname: '/search',
      params: { 'inventory-id': inventoryId },
    });
  }

  return (
    <Screen className="bg-foreground" contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="light" />
      <ScrollView
        className="bg-background"
        contentContainerClassName="pb-28"
        refreshControl={
          <RefreshControl
            colors={[colors.primary]}
            refreshing={pullToRefresh.refreshing}
            tintColor={colors.primary}
            onRefresh={pullToRefresh.onRefresh}
          />
        }
        showsVerticalScrollIndicator={false}>
        <NodesHomeHeader
          firstName={firstName}
          folderCount={folderCount}
          initial={initial}
          itemCount={itemCount}
          placeCount={topLevelNodes.length}
          onOpenProfile={() => router.push('/settings')}
          onSearch={openSearch}
        />

        <View className="gap-8 px-6 pt-6">
          {inventories.length > 1 ? (
            <ScrollView
              horizontal
              contentContainerClassName="gap-2"
              showsHorizontalScrollIndicator={false}>
              {inventories.map((item) => (
                <Chip
                  accessibilityRole="radio"
                  key={item.id}
                  label={item.title}
                  selected={item.id === inventoryId}
                  size="md"
                  onPress={() => setSelectedInventoryId(item.id)}
                />
              ))}
            </ScrollView>
          ) : null}

          <NodesHomeRecentSection
            items={recentEntries}
            onOpenItem={openNode}
            onViewAll={openSearch}
          />

          {unlocatedItems.length > 0 ? (
            <NodesHomeUnlocatedCard
              count={unlocatedItems.length}
              onPress={() => router.push(`/nodes/${unlocatedItems[0]?.id}/move`)}
            />
          ) : null}

          <NodesHomePlacesSection
            places={frequentPlaces}
            onOpenPlace={openNode}
            onViewSpaces={() => router.push('/places')}
          />
        </View>
      </ScrollView>

      <Pressable
        accessibilityLabel="Adicionar item"
        accessibilityRole="button"
        className="absolute bottom-6 right-6 h-15 w-15 items-center justify-center rounded-full bg-primary active:opacity-80"
        style={{ boxShadow: shadows.primary }}
        onPress={openCreateNode}>
        <AppIcon color={colors.primaryForeground} name="add" size={24} strokeWidth={2.4} />
      </Pressable>
    </Screen>
  );
}

function sortedNodes(
  nodes: readonly NodeListItem[],
  compare: (left: NodeListItem, right: NodeListItem) => number,
): NodeListItem[] {
  const sorted = [...nodes];

  // O Hermes do RN ainda não expõe `toSorted`; a cópia preserva o cache da query imutável.
  // oxlint-disable-next-line unicorn/no-array-sort
  sorted.sort(compare);
  return sorted;
}

function openNode(nodeId: string): void {
  router.push(`/nodes/${nodeId}`);
}
