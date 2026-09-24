import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';

import { ReminderCard } from '@/features/reminders/components/reminder-card';
import { ReminderSheet } from '@/features/reminders/components/reminder-sheet';
import { useCancelReminderMutation } from '@/features/reminders/hooks/use-reminder-mutations';
import { useActiveNodeRemindersQuery } from '@/features/reminders/hooks/use-reminder-query';
import type { Reminder } from '@/features/reminders/types/reminder.types';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { getApiErrorMessage } from '@/shared/services/api-error';

type NodeRemindersSectionProps = {
  nodeId: string;
  nodeTitle: string;
  contextLabel?: string;
  openRequest?: number;
};

type SheetState = {
  visible: boolean;
  reminder?: Reminder;
  key: number;
};

export function NodeRemindersSection({
  nodeId,
  nodeTitle,
  contextLabel,
  openRequest = 0,
}: NodeRemindersSectionProps) {
  const { t } = useTranslation(['reminders', 'common']);
  const remindersQuery = useActiveNodeRemindersQuery(nodeId);
  const cancelMutation = useCancelReminderMutation(nodeId);
  const [sheet, setSheet] = useState<SheetState>({ visible: false, key: 0 });

  const [handledRequest, setHandledRequest] = useState(openRequest);

  if (openRequest !== handledRequest) {
    setHandledRequest(openRequest);
    setSheet((current) => ({ visible: true, key: current.key + 1 }));
  }

  const reminders = remindersQuery.data ?? [];

  function open(reminder?: Reminder): void {
    setSheet((current) => ({ visible: true, reminder, key: current.key + 1 }));
  }

  function close(): void {
    setSheet((current) => ({ ...current, visible: false }));
  }

  function confirmCancel(reminder: Reminder): void {
    Alert.alert(t('reminders:node.cancelTitle'), t('reminders:node.cancelBody'), [
      { text: t('reminders:node.keep'), style: 'cancel' },
      {
        text: t('common:remove'),
        style: 'destructive',
        onPress: () => {
          cancelMutation.mutate(reminder.id, {
            onError: (error) =>
              Alert.alert(t('reminders:node.cancelErrorTitle'), getApiErrorMessage(error)),
          });
        },
      },
    ]);
  }

  return (
    <>
      {reminders.length > 0 ? (
        <View className="gap-2.5">
          <SectionTitle
            actionLabel={t('reminders:node.addShort')}
            title={t('reminders:node.title')}
            variant="overline"
            onAction={() => open()}
          />
          <View className="gap-2">
            {reminders.map((reminder) => (
              <ReminderCard
                cancelPending={cancelMutation.isPending}
                key={reminder.id}
                reminder={reminder}
                onCancel={() => confirmCancel(reminder)}
                onPress={() => open(reminder)}
              />
            ))}
          </View>
        </View>
      ) : null}
      <ReminderSheet
        contextLabel={contextLabel}
        key={sheet.key}
        nodeId={nodeId}
        nodeTitle={nodeTitle}
        reminder={sheet.reminder}
        visible={sheet.visible}
        onClose={close}
      />
    </>
  );
}
