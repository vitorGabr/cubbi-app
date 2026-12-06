import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

import { AssistantEntryCard } from '@/features/assistant/components/assistant-entry-card';
import { InsightsSummaryCard } from '@/features/insights/components/insights-summary-card';
import { EnvironmentCard } from '@/features/nodes/components/environment-card';
import { HomeHeader } from '@/features/nodes/components/home-header';
import { ItemRow } from '@/features/nodes/components/item-row';
import { NodesHomeSkeleton } from '@/features/nodes/components/nodes-home-skeleton';
import { useEnvironmentActions } from '@/features/nodes/hooks/use-environment-actions';
import { useNodeActions } from '@/features/nodes/hooks/use-node-actions';
import { useRecentNodesQuery, useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { isEnvironment } from '@/features/nodes/services/environment';
import { buildNodeIndex, nodeLocationLabel } from '@/features/nodes/services/node-location';
import { HomeRemindersSection } from '@/features/reminders/components/home-reminders-section';
import { useUpcomingRemindersQuery } from '@/features/reminders/hooks/use-reminder-query';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { OfflineState } from '@/shared/components/feedback/offline-state';
import { Card } from '@/shared/components/ui/card';
import { ListDivider } from '@/shared/components/ui/list-row';
import { NavIcon } from '@/shared/components/ui/nav-icon';
import { Screen } from '@/shared/components/ui/screen';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { cn } from '@/shared/lib/cn';
import { hasNativeHeader } from '@/shared/lib/native-header';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';

const AnimatedView = withUniwind(Animated.View);

const SEARCH_ICON_SIZE = 32;

const HOME_ENVIRONMENTS_LIMIT = 4;
const HOME_RECENT_ITEMS_LIMIT = 5;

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

  if (isWaitingForNetwork(rootsQuery)) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <StatusBar style="auto" />
        <HomeHeader />
        <OfflineState />
      </Screen>
    );
  }

  if (isFirstLoad(rootsQuery) || isFirstLoad(recentQuery) || isFirstLoad(remindersQuery)) {
    return <NodesHomeSkeleton />;
  }

  if (rootsQuery.isError) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <StatusBar style="auto" />
        <HomeHeader />
        <ErrorState error={rootsQuery.error} onRetry={() => void rootsQuery.refetch()} />
      </Screen>
    );
  }

  const environments = rootsQuery.data ?? [];
  const recentNodes = recentQuery.data ?? [];

  const recentItems = recentNodes.filter((node) => !isEnvironment(node));
  const nodeIndex = buildNodeIndex(environments, recentNodes);
  const upcomingReminders = remindersQuery.data ?? [];

  if (environments.length === 0) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <StatusBar style="auto" />
        <HomeHeader />
        <EmptyState
          actionIcon="add"
          actionLabel={t('nodes:home.emptyAction')}
          description={t('nodes:home.emptyDescription')}
          illustration="caixa-vazia"
          title={t('nodes:home.emptyTitle')}
          onAction={openCreateEnvironment}
        />
      </Screen>
    );
  }

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerClassName={cn('gap-6 px-5 pb-8', hasNativeHeader && 'pt-2')}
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
        <HomeHeader />

        <Pressable
          accessibilityLabel={t('nodes:home.searchLabel')}
          accessibilityRole="search"
          className="h-13 flex-row items-center gap-3 rounded-lg bg-secondary px-4 active:bg-surface-tertiary"
          onPress={openSearch}>
          <NavIcon
            name="search"
            size={SEARCH_ICON_SIZE}
            tintColorClassName="accent-muted-foreground-2"
          />
          <Text className="font-sans-medium text-body text-muted-foreground-2">
            {t('nodes:home.searchPlaceholder')}
          </Text>
        </Pressable>

        <AssistantEntryCard />

        <View className="gap-3.5">
          <SectionTitle
            actionLabel={t('nodes:home.seeAll')}
            title={t('nodes:home.myEnvironments')}
            onAction={openEnvironments}
          />
          <View className="gap-3">
            {chunkPairs(environments.slice(0, HOME_ENVIRONMENTS_LIMIT)).map((pair, rowIndex) => (
              <View className="flex-row gap-3" key={rowIndex}>
                {pair.map((environment) => (
                  <AnimatedView
                    className="flex-1"
                    exiting={FadeOut.duration(200)}
                    key={environment.id}
                    layout={LinearTransition}>
                    <EnvironmentCard
                      deleting={environment.id === deletingEnvironmentId}
                      node={environment}
                      menu={environmentMenu(environment)}
                    />
                  </AnimatedView>
                ))}
                {pair.length === 1 ? <View className="flex-1" /> : null}
              </View>
            ))}
          </View>
        </View>

        <InsightsSummaryCard />

        {recentItems.length > 0 ? <HomeRemindersSection reminders={upcomingReminders} /> : null}

        <View className="gap-3">
          <SectionTitle
            actionLabel={recentItems.length > 0 ? t('nodes:home.seeAll') : undefined}
            title={t('nodes:home.recentItems')}
            onAction={openSearch}
          />
          {recentItems.length === 0 ? (
            <Card className="items-center gap-2 px-6 py-8" variant="outlined">
              <Text className="text-center font-sans-bold text-base text-foreground">
                {t('nodes:home.noItemsTitle')}
              </Text>
              <Text className="text-center font-sans text-sm leading-5 text-muted-foreground">
                {t('nodes:home.noItemsBody')}
              </Text>
            </Card>
          ) : (
            <Card>
              {recentItems.slice(0, HOME_RECENT_ITEMS_LIMIT).map((item, index) => (
                <AnimatedView
                  exiting={FadeOut.duration(200)}
                  key={item.id}
                  layout={LinearTransition}>
                  {index > 0 ? <ListDivider /> : null}
                  <ItemRow
                    deleting={item.id === deletingNodeId}
                    node={item}
                    subtitle={nodeLocationLabel(item, nodeIndex)}
                    menu={nodeMenu(item)}
                    href={`/nodes/${item.id}`}
                  />
                </AnimatedView>
              ))}
            </Card>
          )}
        </View>
      </ScrollView>

      {nodeActionsSheet}
      {environmentActionsSheet}
    </Screen>
  );
}

function chunkPairs<T>(list: T[]): T[][] {
  const pairs: T[][] = [];
  for (let index = 0; index < list.length; index += 2) {
    pairs.push(list.slice(index, index + 2));
  }
  return pairs;
}

function openSearch(): void {
  router.push('/search');
}

function openEnvironments(): void {
  router.push('/environments');
}

function openCreateEnvironment(): void {
  router.push('/environments/new');
}
