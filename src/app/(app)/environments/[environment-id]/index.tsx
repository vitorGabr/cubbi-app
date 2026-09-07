import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { FlatList, Pressable, Text, View } from 'react-native';

import { useEnvironmentActions } from '@/features/nodes/components/environment-actions-sheet';
import { ItemRow } from '@/features/nodes/components/item-row';
import { useNodeActions } from '@/features/nodes/components/node-actions-sheet';
import { useNodeChildrenQuery, useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import {
  environmentIconOf,
  environmentTintOf,
  itemCountLabel,
} from '@/features/nodes/services/environment';
import type { Node, NodeListItem } from '@/features/nodes/types/node.types';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Button } from '@/shared/components/ui/button';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { IconButton } from '@/shared/components/ui/icon-button';
import { ListDivider } from '@/shared/components/ui/list-row';
import { Screen } from '@/shared/components/ui/screen';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { colors } from '@/shared/design/theme';
import { tintBackgroundClass } from '@/shared/design/tints';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { cn } from '@/shared/lib/cn';

export default function EnvironmentScreen() {
  const { 'environment-id': environmentId } = useLocalSearchParams<{ 'environment-id': string }>();
  const nodeQuery = useNodeQuery(environmentId);
  const childrenQuery = useNodeChildrenQuery(environmentId);
  const { openNodeActions, nodeActionsSheet } = useNodeActions();
  const { openEnvironmentActions, environmentActionsSheet } = useEnvironmentActions({
    onTrashed: () => router.back(),
  });
  const pullToRefresh = usePullToRefresh(() =>
    Promise.all([nodeQuery.refetch(), childrenQuery.refetch()]),
  );

  if (nodeQuery.isLoading) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <LoadingState label="Abrindo ambiente..." />
      </Screen>
    );
  }

  if (nodeQuery.isError || !nodeQuery.data) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <ErrorState error={nodeQuery.error} onRetry={() => void nodeQuery.refetch()} />
      </Screen>
    );
  }

  const environment = nodeQuery.data;
  const items = childrenQuery.data ?? [];

  function openCreateItem(): void {
    router.push({ pathname: '/nodes/create', params: { parentId: environmentId } });
  }

  function openSearchHere(): void {
    router.push({ pathname: '/search', params: { 'root-id': environmentId } });
  }

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <FlatList
        contentContainerClassName="grow px-5 pb-32"
        data={items}
        keyExtractor={(item) => item.id}
        refreshing={pullToRefresh.refreshing}
        ItemSeparatorComponent={ListDivider}
        renderItem={({ item }) => (
          <ItemRow
            node={item}
            subtitle={item.description ?? undefined}
            onLongPress={() => openNodeActions(item)}
            onPress={() => router.push(`/nodes/${item.id}`)}
          />
        )}
        showsVerticalScrollIndicator={false}
        onRefresh={pullToRefresh.onRefresh}
        ListHeaderComponent={
          <EnvironmentHeader
            environment={environment}
            onMore={() => openEnvironmentActions(toListItem(environment))}
            onSearch={openSearchHere}
          />
        }
        ListEmptyComponent={
          childrenQuery.isLoading ? (
            <LoadingState label="Carregando itens..." />
          ) : childrenQuery.isError ? (
            <ErrorState error={childrenQuery.error} onRetry={() => void childrenQuery.refetch()} />
          ) : (
            <EmptyState
              description="Fotografe ou descreva o primeiro item guardado aqui."
              icon3d="caixa-aberta"
              title="Nada guardado ainda"
            />
          )
        }
      />

      <View className="absolute inset-x-5 bottom-6">
        <Button icon="add" label="Adicionar item" onPress={openCreateItem} />
      </View>

      {nodeActionsSheet}
      {environmentActionsSheet}
    </Screen>
  );
}

type EnvironmentHeaderProps = {
  environment: Node;
  onMore: () => void;
  onSearch: () => void;
};

function EnvironmentHeader({ environment, onMore, onSearch }: EnvironmentHeaderProps) {
  return (
    <View className="gap-5 pb-3">
      <View className="flex-row items-center justify-between py-3">
        <IconButton accessibilityLabel="Voltar" icon="back" onPress={() => router.back()} />
        <IconButton accessibilityLabel="Mais opções" icon="more-vertical" onPress={onMore} />
      </View>

      <View
        className={cn(
          'flex-row items-center gap-4 rounded-2xl px-5 py-5',
          tintBackgroundClass[environmentTintOf(environment)],
        )}>
        <Icon3D name={environmentIconOf(environment)} size={88} />
        <View className="min-w-0 flex-1">
          <Text
            className="font-sans-extrabold text-[26px] leading-8 tracking-[-0.6px] text-foreground"
            numberOfLines={2}>
            {environment.title}
          </Text>
          <Text className="mt-1 font-sans text-[15px] text-muted-foreground">
            {itemCountLabel(environment.childrenCount)}
          </Text>
        </View>
      </View>

      {environment.childrenCount > 0 ? (
        <Pressable
          accessibilityLabel={`Buscar em ${environment.title}`}
          accessibilityRole="search"
          className="h-12 flex-row items-center gap-3 rounded-md bg-input px-4 active:bg-surface-tertiary"
          onPress={onSearch}>
          <AppIcon color={colors.mutedForeground2} name="search" size={20} />
          <Text className="font-sans-medium text-[15px] text-muted-foreground-2">
            Buscar neste ambiente
          </Text>
        </Pressable>
      ) : null}

      <SectionTitle title="Itens" variant="overline" />
    </View>
  );
}

/** O menu de ações trabalha com o formato das listas; o detalhe só tem o `Node` puro. */
function toListItem(node: Node): NodeListItem {
  return { ...node, thumbnailUrl: null };
}
