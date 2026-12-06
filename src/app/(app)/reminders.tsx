import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView } from 'react-native';

import { useAddFlow } from '@/features/command/hooks/use-add-flow';
import { ReminderRow } from '@/features/reminders/components/reminder-row';
import { useUpcomingRemindersQuery } from '@/features/reminders/hooks/use-reminder-query';
import type { Reminder } from '@/features/reminders/types/reminder.types';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { QueryGate } from '@/shared/components/feedback/query-gate';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';

export default function RemindersScreen() {
  const { t } = useTranslation('reminders');
  const remindersQuery = useUpcomingRemindersQuery();

  return (
    <QueryGate header={<ScreenHeader title={t('list.title')} />} query={remindersQuery}>
      {(reminders) => (
        <RemindersContent reminders={reminders} onRefresh={() => remindersQuery.refetch()} />
      )}
    </QueryGate>
  );
}

type RemindersContentProps = {
  reminders: Reminder[];
  onRefresh: () => Promise<unknown>;
};

function RemindersContent({ reminders, onRefresh }: RemindersContentProps) {
  const { t } = useTranslation('reminders');
  const pullToRefresh = usePullToRefresh(onRefresh);
  const addFlow = useAddFlow();

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <ScreenHeader title={t('list.title')} />
      {reminders.length === 0 ? (
        <EmptyState
          actionIcon="bell"
          actionLabel={t('list.emptyAction')}
          bibi="neutra"
          description={t('list.emptyBody')}
          title={t('list.emptyTitle')}
          onAction={() => addFlow.pickItemFor('reminder')}
        />
      ) : (
        <ScrollView
          contentContainerClassName="pb-6"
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
          {reminders.map((reminder) => (
            <ReminderRow
              key={reminder.id}
              reminder={reminder}
              onPress={() => router.push(`/nodes/${reminder.nodeId}`)}
            />
          ))}
        </ScrollView>
      )}
      {addFlow.sheets}
    </Screen>
  );
}
