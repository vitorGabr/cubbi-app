import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { FlatList, Pressable, Text, View } from 'react-native';

import { useNodeActions } from '@/features/nodes/components/node-actions-sheet';
import { NodeBreadcrumb } from '@/features/nodes/components/node-breadcrumb';
import { NodeDetailChildCard } from '@/features/nodes/components/node-detail-child-card';
import { NodeDetailHero } from '@/features/nodes/components/node-detail-hero';
import { NodeDetailsSkeleton } from '@/features/nodes/components/node-details-skeleton';
import { useNodeChildrenQuery, useNodeDetailsQuery } from '@/features/nodes/hooks/use-node-query';
import { useRecordNodeVisit } from '@/features/nodes/hooks/use-record-node-visit';
import { NodeRemindersSection } from '@/features/reminders/components/node-reminders-section';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Screen } from '@/shared/components/ui/screen';
import { colors } from '@/shared/design/theme';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { formatCompactDate, formatRelativeDate } from '@/shared/lib/date';

export default function NodeDetailsScreen() {
  const { 'node-id': nodeId } = useLocalSearchParams<{ 'node-id': string }>();
  const detailsQuery = useNodeDetailsQuery(nodeId);
  const childrenQuery = useNodeChildrenQuery(nodeId);
  const { openNodeActions, nodeActionsSheet } = useNodeActions();

  useRecordNodeVisit(nodeId);
  const pullToRefresh = usePullToRefresh(() =>
    Promise.all([detailsQuery.refetch(), childrenQuery.refetch()]),
  );

  if (detailsQuery.isLoading) {
    return (
      <Screen className="bg-white" contentClassName="px-0" edges={['left', 'right']}>
        <NodeDetailsSkeleton />
      </Screen>
    );
  }

  if (detailsQuery.isError || !detailsQuery.data) {
    return (
      <Screen>
        <ErrorState error={detailsQuery.error} onRetry={() => void detailsQuery.refetch()} />
      </Screen>
    );
  }

  const { node, path, images } = detailsQuery.data;
  const heroImage = images[0];
  const children = childrenQuery.data ?? [];
  const isFolder = node.childrenCount > 0;

  function openCreateChild(): void {
    router.push({ pathname: '/nodes/create', params: { parentId: nodeId } });
  }

  function openFolderSearch(): void {
    router.push({ pathname: '/search', params: { 'root-id': nodeId } });
  }

  return (
    <Screen className="bg-white" contentClassName="px-0" edges={['left', 'right']}>
      <StatusBar style="dark" />

      <FlatList
        className="bg-white"
        contentContainerClassName="grow bg-white pb-10"
        data={isFolder ? children : []}
        keyExtractor={(child) => child.id}
        refreshing={pullToRefresh.refreshing}
        renderItem={({ item }) => (
          <View className="bg-white px-6 pb-2.5">
            <NodeDetailChildCard
              node={item}
              onLongPress={() => openNodeActions(item)}
              onPress={() => router.push(`/nodes/${item.id}`)}
            />
          </View>
        )}
        onRefresh={pullToRefresh.onRefresh}
        ListHeaderComponent={
          <View className="bg-white">
            <NodeDetailHero
              compact={isFolder}
              image={heroImage}
              title={node.title}
              onBack={() => router.back()}
              onEdit={() => router.push(`/nodes/${nodeId}/edit`)}
              onMore={() => router.push(`/nodes/${nodeId}/actions`)}
            />

            <View className="-mt-8 rounded-t-4xl bg-white px-6 pb-4 pt-6">
              <NodeBreadcrumb
                highlightLast={!isFolder}
                includeCurrent={false}
                path={path}
                variant="plain"
              />

              {isFolder ? (
                <FolderDetails
                  childrenCount={node.childrenCount}
                  title={node.title}
                  onAdd={openCreateChild}
                  onSearch={openFolderSearch}
                />
              ) : (
                <ItemDetails
                  createdAt={node.createdAt}
                  description={node.description}
                  imagesCount={images.length}
                  nodeId={nodeId}
                  title={node.title}
                  updatedAt={node.updatedAt}
                  onAdd={openCreateChild}
                />
              )}
            </View>
          </View>
        }
        ListEmptyComponent={
          isFolder ? (
            childrenQuery.isError ? (
              <View className="bg-white px-6 pt-2">
                <ErrorState
                  error={childrenQuery.error}
                  onRetry={() => void childrenQuery.refetch()}
                />
              </View>
            ) : childrenQuery.isLoading ? null : (
              <View className="bg-white px-6 pt-2">
                <EmptyState
                  actionLabel="Adicionar item"
                  description="Adicione o primeiro item dentro desta pasta."
                  icon="folder"
                  title="Nada guardado aqui"
                  onAction={openCreateChild}
                />
              </View>
            )
          ) : null
        }
      />

      {nodeActionsSheet}
    </Screen>
  );
}

type ItemDetailsProps = {
  nodeId: string;
  title: string;
  description: string | null;
  imagesCount: number;
  createdAt: string;
  updatedAt: string;
  onAdd: () => void;
};

function ItemDetails({
  nodeId,
  title,
  description,
  imagesCount,
  createdAt,
  updatedAt,
  onAdd,
}: ItemDetailsProps) {
  return (
    <View className="pt-3">
      <View className="flex-row items-center gap-3">
        <Text className="min-w-0 flex-1 font-sans-extrabold text-[30px] leading-9 text-foreground">
          {title}
        </Text>
        {imagesCount > 0 && (
          <View className="flex-row items-center gap-2 rounded-full bg-accent px-3.5 py-2">
            <AppIcon color={colors.primary} name="gallery" size={14} strokeWidth={2.4} />
            <Text className="font-sans-bold text-[13px] text-accent-foreground">
              {imagesCount} {imagesCount === 1 ? 'foto' : 'fotos'}
            </Text>
          </View>
        )}
      </View>

      <Text className="mt-5 font-sans text-[17px] leading-7 text-foreground-muted">
        {description || 'Nenhuma descrição foi adicionada.'}
      </Text>

      <View className="mt-5 flex-row gap-2.5">
        <DateCard label="Guardado" value={formatCompactDate(createdAt)} />
        <DateCard label="Confirmado" value={formatRelativeDate(updatedAt)} />
      </View>

      <NodeRemindersSection nodeId={nodeId} />

      <Pressable
        accessibilityLabel="Guardar itens aqui dentro"
        accessibilityRole="button"
        className="mt-5 flex-row items-center gap-3.5 rounded-xl border border-dashed border-accent-border px-4.5 py-5 active:bg-accent"
        onPress={onAdd}>
        <View className="h-11 w-11 items-center justify-center rounded-md bg-accent">
          <AppIcon color={colors.primary} name="folder" size={22} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-[15px] text-foreground">
            Guardar itens aqui dentro
          </Text>
          <Text className="mt-0.5 font-sans text-[13px] leading-5 text-muted-foreground-3">
            Transforme em pasta se este item guardar várias coisas.
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

type FolderDetailsProps = {
  title: string;
  childrenCount: number;
  onAdd: () => void;
  onSearch: () => void;
};

function FolderDetails({ title, childrenCount, onAdd, onSearch }: FolderDetailsProps) {
  return (
    <View className="pt-2">
      <View className="flex-row items-center gap-3">
        <AppIcon color={colors.primary} name="folder" size={24} strokeWidth={2.4} />
        <Text className="min-w-0 flex-1 font-sans-extrabold text-[27px] leading-9 text-foreground">
          {title}
        </Text>
      </View>
      <Text className="mt-2 font-sans text-[15px] text-muted-foreground-3">
        Pasta · {childrenCount} {childrenCount === 1 ? 'item dentro' : 'itens dentro'}
      </Text>

      {/* Só a aparência de campo: digitar acontece na tela de busca, já com esta pasta como escopo. */}
      <Pressable
        accessibilityLabel="Buscar nesta pasta"
        accessibilityRole="search"
        className="mt-5 flex-row items-center gap-2.5 rounded-xl border border-border-soft bg-white px-4 py-4 active:bg-background"
        onPress={onSearch}>
        <AppIcon color={colors.primary} name="search" size={18} />
        <Text className="font-sans text-[16px] text-muted-foreground-3">Buscar nesta pasta</Text>
      </Pressable>

      <View className="mt-5 flex-row items-center justify-between">
        <Text className="font-sans-bold text-[15px] text-muted-foreground">
          O que tem aqui dentro
        </Text>
        <Pressable
          accessibilityLabel="Adicionar item aqui"
          accessibilityRole="button"
          className="px-1 py-2 active:opacity-60"
          onPress={onAdd}>
          <Text className="font-sans-bold text-[15px] text-accent-foreground">Adicionar</Text>
        </Pressable>
      </View>
    </View>
  );
}

function DateCard({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-w-0 flex-1 rounded-xl bg-background px-4 py-3.5">
      <Text className="font-sans-bold text-[11px] uppercase text-muted-foreground-3">{label}</Text>
      <Text className="mt-1 font-sans-bold text-[15px] text-foreground" numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}
