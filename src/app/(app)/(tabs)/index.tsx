import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { EnvironmentCard } from '@/features/nodes/components/environment-card';
import { useEnvironmentActions } from '@/features/nodes/components/environment-actions-sheet';
import { ItemRow } from '@/features/nodes/components/item-row';
import { useNodeActions } from '@/features/nodes/components/node-actions-sheet';
import { NodesHomeSkeleton } from '@/features/nodes/components/nodes-home-skeleton';
import { useRecentNodesQuery, useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { isEnvironment } from '@/features/nodes/services/environment';
import { buildNodeIndex, nodeLocationLabel } from '@/features/nodes/services/node-location';
import { HomeRemindersSection } from '@/features/reminders/components/home-reminders-section';
import { useUpcomingRemindersQuery } from '@/features/reminders/hooks/use-reminder-query';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppIconTile, BrandWordmark } from '@/shared/components/ui/brand-mark';
import { Card } from '@/shared/components/ui/card';
import { IconButton } from '@/shared/components/ui/icon-button';
import { ListDivider } from '@/shared/components/ui/list-row';
import { Screen } from '@/shared/components/ui/screen';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';

const HOME_ENVIRONMENTS_LIMIT = 4;
const HOME_RECENT_ITEMS_LIMIT = 5;

const RECENT_FETCH_LIMIT = 100;

export default function HomeScreen() {
  const rootsQuery = useRootNodesQuery();
  const recentQuery = useRecentNodesQuery(RECENT_FETCH_LIMIT);
  const remindersQuery = useUpcomingRemindersQuery();
  const { openNodeActions, nodeActionsSheet } = useNodeActions();
  const { openEnvironmentActions, environmentActionsSheet } = useEnvironmentActions();
  const pullToRefresh = usePullToRefresh(() =>
    Promise.all([rootsQuery.refetch(), recentQuery.refetch(), remindersQuery.refetch()]),
  );

  if (rootsQuery.isLoading || recentQuery.isLoading || remindersQuery.isLoading) {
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
          actionLabel="Criar primeiro ambiente"
          description="Comece criando um ambiente, como Quarto ou Cozinha, e guarde seus itens nele."
          icon3d="caixa-aberta"
          title="Sua casa começa aqui"
          onAction={openCreateEnvironment}
        />
      </Screen>
    );
  }

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerClassName="gap-6 px-5 pb-8"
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
          accessibilityLabel="Buscar um item"
          accessibilityRole="search"
          className="h-[52px] flex-row items-center gap-3 rounded-lg bg-input px-4 active:bg-surface-tertiary"
          onPress={openSearch}>
          <AppIcon colorClassName="accent-muted-foreground-2" name="search" size={22} />
          <Text className="font-sans-medium text-[17px] text-muted-foreground-2">
            Buscar um item...
          </Text>
        </Pressable>

        <View className="gap-3.5">
          <SectionTitle
            actionLabel="Ver todos"
            title="Meus ambientes"
            onAction={openEnvironments}
          />
          <View className="gap-3">
            {chunkPairs(environments.slice(0, HOME_ENVIRONMENTS_LIMIT)).map((pair, rowIndex) => (
              <View className="flex-row gap-3" key={rowIndex}>
                {pair.map((environment) => (
                  <EnvironmentCard
                    key={environment.id}
                    node={environment}
                    onLongPress={() => openEnvironmentActions(environment)}
                    onPress={() => router.push(`/environments/${environment.id}`)}
                  />
                ))}
                {pair.length === 1 ? <View className="flex-1" /> : null}
              </View>
            ))}
          </View>
        </View>

        {recentItems.length > 0 ? <HomeRemindersSection reminders={upcomingReminders} /> : null}

        <View className="gap-3">
          <SectionTitle
            actionLabel={recentItems.length > 0 ? 'Ver todos' : undefined}
            title="Itens recentes"
            onAction={openSearch}
          />
          {recentItems.length === 0 ? (
            <Card className="items-center gap-2 px-6 py-8" variant="outlined">
              <Text className="text-center font-sans-bold text-[16px] text-foreground">
                Nenhum item guardado ainda
              </Text>
              <Text className="text-center font-sans text-[14px] leading-5 text-muted-foreground">
                Toque em “Adicionar” para fotografar seu primeiro item.
              </Text>
            </Card>
          ) : (
            <Card>
              {recentItems.slice(0, HOME_RECENT_ITEMS_LIMIT).map((item, index) => (
                <View key={item.id}>
                  {index > 0 ? <ListDivider /> : null}
                  <ItemRow
                    node={item}
                    subtitle={nodeLocationLabel(item, nodeIndex)}
                    onLongPress={() => openNodeActions(item)}
                    onPress={() => router.push(`/nodes/${item.id}`)}
                  />
                </View>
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

function HomeHeader() {
  return (
    <View className="flex-row items-center justify-between py-2">
      <View className="flex-row items-center gap-2.5">
        <AppIconTile transparent size={40} />
        <BrandWordmark />
      </View>
      <IconButton
        accessibilityLabel="Configurações"
        colorClassName="accent-primary"
        icon="settings"
        variant="ghost"
        onPress={() => router.navigate('/settings')}
      />
    </View>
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
