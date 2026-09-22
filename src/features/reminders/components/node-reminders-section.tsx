import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, Text, View } from 'react-native';

import { ReminderCard } from '@/features/reminders/components/reminder-card';
import { ReminderSheet } from '@/features/reminders/components/reminder-sheet';
import { useCancelReminderMutation } from '@/features/reminders/hooks/use-reminder-mutations';
import { useNodeRemindersQuery } from '@/features/reminders/hooks/use-reminder-query';
import type { Reminder } from '@/features/reminders/types/reminder.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { Spinner } from '@/shared/components/ui/spinner';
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
  const remindersQuery = useNodeRemindersQuery(nodeId);
  const cancelMutation = useCancelReminderMutation(nodeId);
  const [sheet, setSheet] = useState<SheetState>({ visible: false, key: 0 });

  const [handledRequest, setHandledRequest] = useState(openRequest);

  if (openRequest !== handledRequest) {
    setHandledRequest(openRequest);
    setSheet((current) => ({ visible: true, key: current.key + 1 }));
  }

  const reminders = (remindersQuery.data ?? []).filter((reminder) => reminder.status === 'active');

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
    <View className="gap-2.5">
      <View className="flex-row items-center gap-2">
        <SectionTitle title={t('reminders:node.title')} variant="overline" />
        {remindersQuery.isLoading ? (
          <Spinner colorClassName="accent-muted-foreground-3" size="sm" />
        ) : null}
      </View>

      {reminders.length > 0 ? (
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
      ) : null}

      <Pressable
        accessibilityLabel={t('reminders:node.add')}
        accessibilityRole="button"
        className="flex-row items-center justify-center gap-2 rounded-lg border-[1.5px] border-dashed border-border-strong px-4 py-3.5 active:bg-secondary"
        onPress={() => open()}>
        <AppIcon colorClassName="accent-primary" name="bell" size={18} strokeWidth={2.4} />
        <Text className="font-sans-bold text-subhead text-primary">
          {t('reminders:node.addLabel')}
        </Text>
      </Pressable>

      <ReminderSheet
        contextLabel={contextLabel}
        key={sheet.key}
        nodeId={nodeId}
        nodeTitle={nodeTitle}
        reminder={sheet.reminder}
        visible={sheet.visible}
        onClose={close}
      />
    </View>
  );
}
