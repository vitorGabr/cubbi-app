import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Spinner } from 'panelui-native/components/spinner';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNodePathQuery, useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import { ReminderDatePicker } from '@/features/reminders/components/reminder-date-picker';
import { ReminderRecurrencePicker } from '@/features/reminders/components/reminder-recurrence-picker';
import {
  ReminderWhenGrid,
  type ReminderWhenSelection,
} from '@/features/reminders/components/reminder-when-grid';
import {
  useCreateReminderMutation,
  useUpdateReminderMutation,
} from '@/features/reminders/hooks/use-reminder-mutations';
import {
  useNodeRemindersQuery,
  useReminderPreferencesQuery,
} from '@/features/reminders/hooks/use-reminder-query';
import { getDeviceTimezone } from '@/features/reminders/services/device-timezone';
import {
  buildReminderPresets,
  defaultReminderTime,
} from '@/features/reminders/services/reminder-presets';
import type { Reminder, ReminderRecurrence } from '@/features/reminders/types/reminder.types';
import { FormError } from '@/shared/components/form/form-error';
import { Button } from '@/shared/components/ui/button';
import { formatCompactDateTime } from '@/shared/lib/date';
import { getApiErrorMessage } from '@/shared/services/api-error';

export default function NodeReminderScreen() {
  const { 'node-id': nodeId, reminderId } = useLocalSearchParams<{
    'node-id': string;
    reminderId?: string;
  }>();

  const nodeQuery = useNodeQuery(nodeId);
  const pathQuery = useNodePathQuery(nodeId);
  const remindersQuery = useNodeRemindersQuery(nodeId);
  const preferencesQuery = useReminderPreferencesQuery();

  const reminder = remindersQuery.data?.find((item) => item.id === reminderId);
  const isSettled = !remindersQuery.isLoading && !preferencesQuery.isLoading;

  if (!isSettled) {
    return (
      <View className="items-center bg-card py-16">
        <Spinner className="border-border border-t-muted-foreground-3" size="sm" />
      </View>
    );
  }

  return (
    <ReminderForm
      contextLabel={pathQuery.data?.[0]?.title}
      nodeId={nodeId}
      nodeTitle={nodeQuery.data?.title ?? ''}
      reminder={reminder}
      reminderTime={preferencesQuery.data?.reminderTime ?? defaultReminderTime}
    />
  );
}

type ReminderFormProps = {
  nodeId: string;
  nodeTitle: string;
  contextLabel?: string;
  reminder?: Reminder;
  reminderTime: string;
};

function ReminderForm({
  nodeId,
  nodeTitle,
  contextLabel,
  reminder,
  reminderTime,
}: ReminderFormProps) {
  const insets = useSafeAreaInsets();
  const createMutation = useCreateReminderMutation(nodeId);
  const updateMutation = useUpdateReminderMutation(nodeId);

  const [errorMessage, setErrorMessage] = useState<string | undefined>(undefined);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [recurrence, setRecurrence] = useState<ReminderRecurrence>(reminder?.recurrence ?? 'never');
  const [customDate, setCustomDate] = useState<Date>(() =>
    reminder ? new Date(reminder.scheduledAt) : new Date(),
  );
  const [selection, setSelection] = useState<ReminderWhenSelection>(() =>
    reminder ? { kind: 'custom' } : { kind: 'preset', presetId: 'tomorrow' },
  );

  const presets = useMemo(() => buildReminderPresets(new Date(), reminderTime), [reminderTime]);

  const selectedDate =
    selection.kind === 'custom'
      ? customDate
      : (presets.find((preset) => preset.id === selection.presetId)?.date ?? customDate);

  const pending = createMutation.isPending || updateMutation.isPending;

  function submit(): void {
    setErrorMessage(undefined);

    const input = {
      scheduledAt: selectedDate.toISOString(),
      timezone: getDeviceTimezone(),
      recurrence,
    };

    const request = reminder
      ? updateMutation.mutateAsync({ reminderId: reminder.id, input })
      : createMutation.mutateAsync(input);

    void request
      .then(() => router.back())
      .catch((error: unknown) => setErrorMessage(getApiErrorMessage(error)));
  }

  return (
    <View className="bg-card px-6 pt-4" style={{ paddingBottom: insets.bottom + 8 }}>
      <View className="gap-2">
        <Text className="font-sans-extrabold text-[26px] text-foreground">Lembrar deste item</Text>
        <Text className="mt-1 font-sans text-[16px] text-muted-foreground-2" numberOfLines={1}>
          {contextLabel ? `${nodeTitle} · ${contextLabel}` : nodeTitle}
        </Text>
      </View>

      <View className="gap-3 mb-4">
        <Text className="font-sans-bold text-[13px] uppercase tracking-wide text-muted-foreground-3">
          Quando
        </Text>
        {datePickerVisible ? (
          <ReminderDatePicker
            value={selectedDate}
            visible
            onCancel={() => setDatePickerVisible(false)}
            onConfirm={(date) => {
              setCustomDate(date);
              setSelection({ kind: 'custom' });
              setDatePickerVisible(false);
            }}
          />
        ) : (
          <ReminderWhenGrid
            customHint={formatCompactDateTime(customDate.toISOString())}
            presets={presets}
            selection={selection}
            onPickCustom={() => setDatePickerVisible(true)}
            onSelectPreset={(preset) => setSelection({ kind: 'preset', presetId: preset.id })}
          />
        )}
      </View>

      <View className="gap-3 mb-4">
        <Text className="font-sans-bold text-[13px] uppercase tracking-wide text-muted-foreground-3">
          Repetir
        </Text>
        <ReminderRecurrencePicker value={recurrence} onChange={setRecurrence} />
      </View>

      <FormError message={errorMessage} />

      <View className="flex-row gap-3">
        <Button
          className="flex-1"
          disabled={pending}
          label="Cancelar"
          variant="secondary"
          onPress={() => router.back()}
        />
        <Button
          className="flex-[1.6]"
          label={reminder ? 'Salvar lembrete' : 'Criar lembrete'}
          pending={pending}
          onPress={submit}
        />
      </View>
    </View>
  );
}
