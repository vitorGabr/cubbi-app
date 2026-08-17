import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { NodesHomeHeader } from '@/features/nodes/components/nodes-home-header';
import { NodesHomePlacesSection } from '@/features/nodes/components/nodes-home-places-section';
import { NodesHomeRecentSection } from '@/features/nodes/components/nodes-home-recent-section';
import { NodesHomeSkeleton } from '@/features/nodes/components/nodes-home-skeleton';
import { NodesHomeUnlocatedCard } from '@/features/nodes/components/nodes-home-unlocated-card';
import {
  useMostVisitedNodesQuery,
  useRecentNodesQuery,
  useRootNodesQuery,
  useUnfiledNodesCountQuery,
} from '@/features/nodes/hooks/use-node-query';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Screen } from '@/shared/components/ui/screen';
import { colors, shadows } from '@/shared/design/theme';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';

/** Cabem 6 cartões na régua horizontal e 4 no grid de dois por linha. */
const recentLimit = 6;
const mostVisitedLimit = 4;

export default function HomeScreen() {
  const { session } = useAuthSession();
  const rootsQuery = useRootNodesQuery();
  // Todos os feeds abaixo são do usuário inteiro: o servidor os calcula sem escopo nenhum.
  const recentQuery = useRecentNodesQuery(recentLimit);
  const mostVisitedQuery = useMostVisitedNodesQuery(mostVisitedLimit);
  const unfiledCountQuery = useUnfiledNodesCountQuery();
  const pullToRefresh = usePullToRefresh(() =>
    Promise.all([
      rootsQuery.refetch(),
      recentQuery.refetch(),
      mostVisitedQuery.refetch(),
      unfiledCountQuery.refetch(),
    ]),
  );
  const firstName = session?.user.name?.trim().split(/\s+/)[0] || 'você';
  const initial = session?.user.name?.trim().charAt(0).toUpperCase() || '?';

  if (rootsQuery.isLoading || recentQuery.isLoading) {
    return <NodesHomeSkeleton />;
  }

  if (rootsQuery.isError) {
    return (
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <StatusBar style="dark" />
        <ErrorState error={rootsQuery.error} onRetry={() => void rootsQuery.refetch()} />
      </Screen>
    );
  }

  const rootNodes = rootsQuery.data ?? [];
  // Contagens do topo da árvore. Não existe mais um node que englobe tudo, e varrer a árvore
  // inteira custaria uma chamada por raiz — o resumo fala do que esta tela realmente mostra.
  const folderCount = rootNodes.filter((node) => node.childrenCount > 0).length;
  const itemCount = rootNodes.length - folderCount;
  const unfiledCount = unfiledCountQuery.data ?? 0;
  // Só dá para nomear o pai que já está em cache. `/nodes/recent` varre a árvore toda, então um
  // item guardado fundo fica sem rótulo em vez de ganhar um "Sem local" falso.
  const parentTitles = new Map(rootNodes.map((node) => [node.id, node.title] as const));
  const recentEntries = (recentQuery.data ?? []).map((node) => ({
    node,
    location: parentTitles.get(node.parentId ?? '') ?? '',
  }));

  if (rootNodes.length === 0) {
    return (
      <Screen className="bg-foreground" contentClassName="px-0" edges={['top', 'left', 'right']}>
        <StatusBar style="light" />
        <NodesHomeHeader
          firstName={firstName}
          folderCount={0}
          initial={initial}
          itemCount={0}
          onOpenProfile={() => router.push('/settings')}
        />
        <View className="flex-1 bg-background px-6 pt-10">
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
          onOpenProfile={() => router.push('/settings')}
          onSearch={openSearch}
        />

        <View className="gap-8 px-6 pt-6">
          <NodesHomeRecentSection
            items={recentEntries}
            onOpenItem={openNode}
            onViewAll={openSearch}
          />

          {unfiledCount > 0 ? (
            <NodesHomeUnlocatedCard count={unfiledCount} onPress={() => router.push('/places')} />
          ) : null}

          <NodesHomePlacesSection
            places={mostVisitedQuery.data ?? []}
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

function openNode(nodeId: string): void {
  router.push(`/nodes/${nodeId}`);
}

/** Sem `parentId` o cadastro começa no topo; a etapa de local ainda deixa escolher um espaço. */
function openCreateNode(): void {
  router.push('/nodes/create');
}

function openSearch(): void {
  router.push('/search');
}
