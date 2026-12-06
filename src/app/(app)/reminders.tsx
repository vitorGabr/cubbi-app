import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';

import { useAddMenu } from '@/features/command/hooks/use-add-menu';
import { UpcomingReminderRow } from '@/features/reminders/components/upcoming-reminder-row';
import { useUpcomingRemindersQuery } from '@/features/reminders/hooks/use-reminder-query';
import { CenteredInView } from '@/shared/components/feedback/centered-in-view';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { ErrorState } from '@/shared/components/feedback/error-state';
import { LoadingState } from '@/shared/components/feedback/loading-state';
import { OfflineState } from '@/shared/components/feedback/offline-state';
import { ListGroup, ListRow } from '@/shared/components/ui/list-row';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { isFirstLoad, isWaitingForNetwork } from '@/shared/lib/query-status';

export default function RemindersScreen() {
  const { t } = useTranslation(['reminders', 'common']);
  const remindersQuery = useUpcomingRemindersQuery();
  const addMenu = useAddMenu();
  const pullToRefresh = usePullToRefresh(() => remindersQuery.refetch());
  const reminders = remindersQuery.data ?? [];

  function createReminder(): void {
    addMenu.run('reminder');
  }

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <FlatList
        contentContainerClassName="grow gap-1 px-3 pb-10"
        contentInsetAdjustmentBehavior="automatic"
        data={reminders}
        keyExtractor={(reminder) => reminder.id}
        refreshing={pullToRefresh.refreshing}
        renderItem={({ item }) => (
          <UpcomingReminderRow
            reminder={item}
            onPress={() => router.push(`/nodes/${item.nodeId}`)}
          />
        )}
        showsVerticalScrollIndicator={false}
        onRefresh={pullToRefresh.onRefresh}
        ListHeaderComponent={
          <View className="px-2 pb-2">
            <ScreenHeader
              action={{
                icon: 'add',
                label: t('reminders:upcoming.create'),
                onPress: createReminder,
              }}
              subtitle={t('reminders:upcoming.subtitle')}
              title={t('reminders:upcoming.title')}
            />
          </View>
        }
        ListFooterComponent={
          <View className="mt-4 px-2">
            <ListGroup>
              <ListRow
                icon="clock"
                subtitle={t('reminders:upcoming.preferencesHint')}
                title={t('reminders:upcoming.preferences')}
                onPress={() => router.push('/profile/reminders')}
              />
            </ListGroup>
          </View>
        }
        ListEmptyComponent={
          <CenteredInView>
            {isFirstLoad(remindersQuery) ? (
              <LoadingState />
            ) : isWaitingForNetwork(remindersQuery) ? (
              <OfflineState onRetry={() => void remindersQuery.refetch()} />
            ) : remindersQuery.isError ? (
              <ErrorState
                error={remindersQuery.error}
                onRetry={() => void remindersQuery.refetch()}
              />
            ) : (
              <EmptyState
                actionIcon="bell"
                actionLabel={t('reminders:upcoming.emptyAction')}
                description={t('reminders:upcoming.emptyBody')}
                icon3d="lembrete"
                title={t('reminders:upcoming.emptyTitle')}
                onAction={createReminder}
              />
            )}
          </CenteredInView>
        }
      />

      {addMenu.sheets}
    </Screen>
  );
}
