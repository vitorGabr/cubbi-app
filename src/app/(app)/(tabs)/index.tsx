import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

import { EnvironmentCard } from '@/features/nodes/components/environment-card';
import { HomeHeader } from '@/features/nodes/components/home-header';
import { ItemRow } from '@/features/nodes/components/item-row';
import { NodesHomeSkeleton } from '@/features/nodes/components/nodes-home-skeleton';
import { useEnvironmentActions } from '@/features/nodes/hooks/use-environment-actions';
import { useNodeActions } from '@/features/nodes/hooks/use-node-actions';
import { useRecentNodesQuery, useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { isEnvironment } from '@/features/nodes/services/environment';
import { buildNodeIndex, nodeLocationLabel } from '@/features/nodes/services/node-location';
import { useUpcomingRemindersQuery } from '@/features/reminders/hooks/use-reminder-query';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { OfflineState } from '@/shared/components/feedback/offline-state';
import { Screen } from '@/shared/components/ui/screen';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';

const AnimatedView = withUniwind(Animated.View);

const HOME_RECENT_ITEMS_LIMIT = 6;
const RECENT_FETCH_LIMIT = 100;

export default function HomeScreen() {
  const { t } = useTranslation(['nodes', 'common']);
  const rootsQuery = useRootNodesQuery();
  const recentQuery = useRecentNodesQuery(RECENT_FETCH_LIMIT);
  const remindersQuery = useUpcomingRemindersQuery();
  const { deletingNodeId, nodeMenu, nodeActionsSheet } = useNodeActions();
  const { deletingEnvironmentId, environmentMenu, environmentActionsSheet } =
    useEnvironmentActions();
  const pullToRefresh = usePullToRefresh(() =>
    Promise.all([rootsQuery.refetch(), recentQuery.refetch(), remindersQuery.refetch()]),
  );
  const hasReminders = (remindersQuery.data?.length ?? 0) > 0;

  if (isWaitingForNetwork(rootsQuery)) {
    return (
      <HomeFrame>
        <HomeHeader hasReminders={hasReminders} showQuestion={false} />
        <OfflineState onRetry={() => void rootsQuery.refetch()} />
      </HomeFrame>
    );
  }

  if (isFirstLoad(rootsQuery) || isFirstLoad(recentQuery)) {
    return <NodesHomeSkeleton />;
  }

  if (rootsQuery.isError) {
    return (
      <HomeFrame>
        <HomeHeader hasReminders={hasReminders} showQuestion={false} />
        <ErrorState error={rootsQuery.error} onRetry={() => void rootsQuery.refetch()} />
      </HomeFrame>
    );
  }

  const environments = rootsQuery.data ?? [];
  const recentNodes = recentQuery.data ?? [];
  const recentItems = recentNodes.filter((node) => !isEnvironment(node));
  const nodeIndex = buildNodeIndex(environments, recentNodes);

  if (environments.length === 0) {
    return (
      <HomeFrame>
        <HomeHeader hasReminders={hasReminders} showQuestion={false} />
        <EmptyState
          actionIcon="add"
          actionLabel={t('nodes:home.emptyAction')}
          description={t('nodes:home.emptyDescription')}
          illustration="caixa-vazia"
          title={t('nodes:home.emptyTitle')}
          onAction={openCreateEnvironment}
        />
      </HomeFrame>
    );
  }

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerClassName="gap-8 pb-6 pt-2"
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={
          <RefreshControl
            colorsClassName="accent-primary"
            refreshing={pullToRefresh.refreshing}
            tintColorClassName="accent-primary"
            onRefresh={pullToRefresh.onRefresh}
          />
        }
        showsVerticalScrollIndicator={false}>
        <View className="px-4">
          <HomeHeader hasReminders={hasReminders} />
        </View>

        <View className="gap-3.5">
          <View className="px-6">
            <SectionTitle
              actionLabel={t('nodes:home.seeAll')}
              title={t('nodes:home.environments')}
              onAction={openEnvironments}
            />
          </View>
          <ScrollView
            horizontal
            contentContainerClassName="gap-3 px-6"
            showsHorizontalScrollIndicator={false}>
            {environments.map((environment) => (
              <AnimatedView
                exiting={FadeOut.duration(200)}
                key={environment.id}
                layout={LinearTransition}>
                <EnvironmentCard
                  deleting={environment.id === deletingEnvironmentId}
                  menu={environmentMenu(environment)}
                  node={environment}
                />
              </AnimatedView>
            ))}
          </ScrollView>
        </View>

        <View className="gap-1.5 px-6">
          <SectionTitle title={t('nodes:home.recentItems')} />
          {recentItems.length === 0 ? (
            <View className="gap-1 py-4">
              <Text className="font-sans-medium text-subhead text-foreground">
                {t('nodes:home.noItemsTitle')}
              </Text>
              <Text className="font-sans text-footnote leading-5 text-muted-foreground">
                {t('nodes:home.noItemsBody')}
              </Text>
            </View>
          ) : (
            recentItems.slice(0, HOME_RECENT_ITEMS_LIMIT).map((item) => (
              <AnimatedView exiting={FadeOut.duration(200)} key={item.id} layout={LinearTransition}>
                <ItemRow
                  deleting={item.id === deletingNodeId}
                  href={`/nodes/${item.id}`}
                  inset={false}
                  menu={nodeMenu(item)}
                  node={item}
                  subtitle={nodeLocationLabel(item, nodeIndex)}
                />
              </AnimatedView>
            ))
          )}
        </View>
      </ScrollView>

      {nodeActionsSheet}
      {environmentActionsSheet}
    </Screen>
  );
}

function HomeFrame({ children }: { children: ReactNode }) {
  return (
    <Screen contentClassName="px-4 pt-2" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      {children}
    </Screen>
  );
}

function openEnvironments(): void {
  router.push('/environments');
}

function openCreateEnvironment(): void {
  router.push('/environments/new');
}
