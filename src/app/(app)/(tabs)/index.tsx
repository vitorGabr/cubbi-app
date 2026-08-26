import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { FlatList, Platform, Pressable, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView as ScreenSafeAreaView } from 'react-native-screens/experimental';
import { withUniwind } from 'uniwind';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { useNodeActions } from '@/features/nodes/components/node-actions-sheet';
import {
  NodesHomeFilters,
  type NodesHomeFilter,
} from '@/features/nodes/components/nodes-home-filters';
import { NodesHomeHeader } from '@/features/nodes/components/nodes-home-header';
import { NodesHomeItemCard } from '@/features/nodes/components/nodes-home-item-card';
import { NodesHomeSkeleton } from '@/features/nodes/components/nodes-home-skeleton';
import { NodesHomeUnlocatedCard } from '@/features/nodes/components/nodes-home-unlocated-card';
import {
  useNodeChildrenQuery,
  useRecentNodesQuery,
  useRootNodesQuery,
  useUnfiledNodesCountQuery,
} from '@/features/nodes/hooks/use-node-query';
import { buildNodeIndex, nodeLocationLabel } from '@/features/nodes/services/node-location';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { useMeQuery } from '@/features/users/hooks/use-me-query';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Screen } from '@/shared/components/ui/screen';
import { colors } from '@/shared/design/theme';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';

const recentFilterKey = 'recent';
const foldersFilterKey = 'folders';
const spaceFilterPrefix = 'space:';

/**
 * Teto do endpoint. Pedir o máximo de uma vez é o que sustenta duas coisas da tela: o total
 * exato do resumo e o caminho completo de cada card, montado em memória sobre esta lista
 * (que traz a árvore inteira) em vez de uma chamada de `/path` por item.
 */
const recentLimit = 100;

export default function HomeScreen() {
  const { session } = useAuthSession();
  const [filterKey, setFilterKey] = useState<string>(recentFilterKey);
  const rootsQuery = useRootNodesQuery();
  // `/me` entrega a URL assinada do avatar; a sessão fica como fallback para
  // provedores sociais enquanto essa consulta ainda está carregando.
  const meQuery = useMeQuery();
  // Os feeds abaixo são do usuário inteiro: o servidor os calcula sem escopo nenhum.
  const recentQuery = useRecentNodesQuery(recentLimit);
  const unfiledCountQuery = useUnfiledNodesCountQuery();
  const spaceId = filterKey.startsWith(spaceFilterPrefix)
    ? filterKey.slice(spaceFilterPrefix.length)
    : '';
  const spaceChildrenQuery = useNodeChildrenQuery(spaceId);
  const { openNodeActions, nodeActionsSheet } = useNodeActions();
  const pullToRefresh = usePullToRefresh(() =>
    Promise.all([
      rootsQuery.refetch(),
      meQuery.refetch(),
      recentQuery.refetch(),
      unfiledCountQuery.refetch(),
      spaceId ? spaceChildrenQuery.refetch() : Promise.resolve(),
    ]),
  );
  const name = session?.user.name || meQuery.data?.name;
  const firstName = name?.trim().split(/\s+/)[0] || 'você';
  const initial = name?.trim().charAt(0).toUpperCase() || '?';
  const imageUrl = meQuery.data?.image ?? session?.user.image ?? null;

  if (rootsQuery.isLoading || recentQuery.isLoading) {
    return <NodesHomeSkeleton />;
  }

  if (rootsQuery.isError) {
    return (
      <Screen contentClassName="px-5" edges={['top', 'left', 'right', 'bottom']}>
        <StatusBar style="dark" />
        <ErrorState error={rootsQuery.error} onRetry={() => void rootsQuery.refetch()} />
      </Screen>
    );
  }

  const rootNodes = rootsQuery.data ?? [];
  const recentNodes = recentQuery.data ?? [];
  const unfiledCount = unfiledCountQuery.data ?? 0;
  // Espaço é o node do topo que já guarda algo dentro — os soltos viram chip de nada.
  const spaces = rootNodes.filter((node) => node.childrenCount > 0);

  if (rootNodes.length === 0) {
    return (
      <Screen contentClassName="px-5" edges={['top', 'left', 'right']}>
        <StatusBar style="dark" />
        <NodesHomeHeader
          firstName={firstName}
          imageUrl={imageUrl}
          initial={initial}
          onOpenProfile={openProfile}
          onSearch={openSearch}
        />
        <View className="flex-1 pt-10">
          <EmptyState
            actionLabel="Guardar primeiro item"
            description="Comece cadastrando um item ou um espaço, como um cômodo, armário ou caixa."
            title="Nada guardado ainda"
            onAction={openCreateNode}
          />
        </View>
      </Screen>
    );
  }

  const filters: NodesHomeFilter[] = [
    { key: recentFilterKey, label: 'Recentes' },
    ...spaces.map((space) => ({ key: `${spaceFilterPrefix}${space.id}`, label: space.title })),
    { key: foldersFilterKey, label: 'Pastas' },
  ];
  // O espaço selecionado pode ter sido apagado ou esvaziado desde o toque no chip.
  const activeKey = filters.some((filter) => filter.key === filterKey)
    ? filterKey
    : recentFilterKey;
  const spaceChildren = spaceChildrenQuery.data ?? [];
  const items =
    activeKey === recentFilterKey
      ? recentNodes
      : activeKey === foldersFilterKey
        ? spaces
        : spaceChildren;
  // Índice de ancestrais com tudo que já está em mãos: é daqui que sai "Quarto · Cômoda · 1ª gaveta".
  const nodeIndex = buildNodeIndex(rootNodes, recentNodes, spaceChildren);
  const isSpaceLoading = activeKey.startsWith(spaceFilterPrefix) && spaceChildrenQuery.isPending;

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <FlatList
        contentContainerClassName="grow gap-3 px-5 pb-28"
        data={isSpaceLoading ? [] : items}
        keyExtractor={(node) => node.id}
        refreshControl={
          <RefreshControl
            colors={[colors.primary]}
            refreshing={pullToRefresh.refreshing}
            tintColor={colors.primary}
            onRefresh={pullToRefresh.onRefresh}
          />
        }
        renderItem={({ item }) => (
          <NodesHomeItemCard
            location={nodeLocationLabel(item, nodeIndex)}
            node={item}
            onLongPress={() => openNodeActions(item)}
            onPress={() => openNode(item.id)}
          />
        )}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View className="gap-5">
            <NodesHomeHeader
              firstName={firstName}
              imageUrl={imageUrl}
              initial={initial}
              onOpenProfile={openProfile}
              onSearch={openSearch}
            />

            <NodesHomeFilters filters={filters} selectedKey={activeKey} onSelect={setFilterKey} />

            <View className="gap-3">
              <View className="flex-row items-center justify-between gap-4">
                <Text
                  className="min-w-0 flex-1 font-sans-extrabold text-[12px] uppercase tracking-[0.8px] text-muted-foreground-3"
                  numberOfLines={1}>
                  {summaryLabel(activeKey, items, spaces)}
                </Text>
                <Pressable accessibilityRole="button" hitSlop={8} onPress={openSearch}>
                  <Text className="font-sans-bold text-[14px] text-accent-foreground">
                    Ver todos
                  </Text>
                </Pressable>
              </View>

              {unfiledCount > 0 ? (
                <NodesHomeUnlocatedCard count={unfiledCount} onPress={openUnfiled} />
              ) : null}
            </View>
          </View>
        }
        ListEmptyComponent={
          isSpaceLoading ? (
            <LoadingState label="Abrindo o espaço..." />
          ) : spaceChildrenQuery.isError ? (
            <ErrorState
              error={spaceChildrenQuery.error}
              onRetry={() => void spaceChildrenQuery.refetch()}
            />
          ) : (
            <EmptyState
              actionLabel="Guardar item"
              description="Nada guardado por aqui ainda. Cadastre um item para ele aparecer nesta lista."
              title="Lista vazia"
              onAction={openCreateNode}
            />
          )
        }
      />

      <CreateNodeFab onPress={openCreateNode} />

      {nodeActionsSheet}
    </Screen>
  );
}

/**
 * Resumo em caixa alta acima da lista. No filtro de recentes o número só é exato enquanto a
 * árvore couber no `recentLimit`; batendo o teto o rótulo assume o "mais de" em vez de mentir.
 */
function summaryLabel(activeKey: string, items: NodeListItem[], spaces: NodeListItem[]): string {
  const total = items.length;

  if (activeKey === foldersFilterKey) {
    return `${total} ${total === 1 ? 'pasta' : 'pastas'}`;
  }

  if (activeKey === recentFilterKey) {
    return total >= recentLimit
      ? `mais de ${recentLimit} itens guardados`
      : `${total} ${total === 1 ? 'item guardado' : 'itens guardados'}`;
  }

  const space = spaces.find((node) => `${spaceFilterPrefix}${node.id}` === activeKey);

  return `${total} ${total === 1 ? 'item' : 'itens'} em ${space?.title ?? ''}`.trim();
}

function openNode(nodeId: string): void {
  router.push(`/nodes/${nodeId}`);
}

const StyledScreenSafeAreaView = withUniwind(ScreenSafeAreaView);

/**
 * No iOS o tab bar nativo é translúcido e a tela corre por baixo dele — o ajuste automático de
 * inset só alcança o primeiro ScrollView, então um botão absoluto nasceria atrás da barra. O
 * `SafeAreaView` do react-native-screens lê o safe area real da view, que dentro de um filho do
 * `UITabBarController` já inclui a altura da barra. No Android a barra é desenhada em JS e a tela
 * já termina acima dela, então não há o que descontar.
 */
function CreateNodeFab({ onPress }: { onPress: () => void }) {
  const fab = (
    <Pressable
      accessibilityLabel="Adicionar item"
      accessibilityRole="button"
      className="absolute bottom-6 right-5 h-15 w-15 items-center justify-center rounded-full border border-primary bg-primary active:opacity-80"
      onPress={onPress}>
      <AppIcon color={colors.primaryForeground} name="add" size={26} strokeWidth={2.4} />
    </Pressable>
  );

  if (Platform.OS !== 'ios') {
    return fab;
  }

  return (
    <StyledScreenSafeAreaView
      className="absolute inset-0"
      edges={{ bottom: true }}
      pointerEvents="box-none">
      {fab}
    </StyledScreenSafeAreaView>
  );
}

/** Sem `parentId` o cadastro começa no topo; a etapa de local ainda deixa escolher um espaço. */
function openCreateNode(): void {
  router.push('/nodes/create');
}

function openSearch(): void {
  router.push('/search');
}

/** Os itens sem local são justamente as raízes vazias que a aba de espaços lista. */
function openUnfiled(): void {
  router.push('/places');
}

function openProfile(): void {
  router.push('/settings');
}
