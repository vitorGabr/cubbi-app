import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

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
import { useReminderPreferencesQuery } from '@/features/reminders/hooks/use-reminder-query';
import { getDeviceTimezone } from '@/features/reminders/services/device-timezone';
import { REMINDER_KIND_OPTIONS } from '@/features/reminders/services/reminder-kinds';
import {
  buildReminderPresets,
  defaultReminderTime,
} from '@/features/reminders/services/reminder-presets';
import type {
  Reminder,
  ReminderKind,
  ReminderRecurrence,
} from '@/features/reminders/types/reminder.types';
import { FormError } from '@/shared/components/form/form-error';
import { Button } from '@/shared/components/ui/button';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { Radio } from '@/shared/components/ui/radio';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { Sheet, useSheet } from '@/shared/components/ui/sheet';
import { cn } from '@/shared/lib/cn';
import { formatCompactDateTime } from '@/shared/lib/date';
import { getApiErrorMessage } from '@/shared/services/api-error';

type ReminderSheetProps = {
  visible: boolean;
  nodeId: string;
  nodeTitle: string;
  /** Nome do ambiente, para o subtítulo "Chaves de casa · Guarda-roupa". */
  contextLabel?: string;
  /** Presente ao editar um lembrete existente. */
  reminder?: Reminder;
  onClose: () => void;
};

const SNAP_POINTS = ['92%'];

/** Sheet "Lembrar deste item": para quê, quando e com que frequência. */
export function ReminderSheet({
  visible,
  nodeId,
  nodeTitle,
  contextLabel,
  reminder,
  onClose,
}: ReminderSheetProps) {
  const { ref, present, dismiss, onDismiss } = useSheet();
  const preferencesQuery = useReminderPreferencesQuery();
  const createMutation = useCreateReminderMutation(nodeId);
  const updateMutation = useUpdateReminderMutation(nodeId);
  const reminderTime = preferencesQuery.data?.reminderTime ?? defaultReminderTime;

  const [errorMessage, setErrorMessage] = useState<string>();
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [kind, setKind] = useState<ReminderKind>(reminder?.kind ?? 'confirm');
  const [recurrence, setRecurrence] = useState<ReminderRecurrence>(reminder?.recurrence ?? 'never');
  const [customDate, setCustomDate] = useState<Date>(() =>
    reminder ? new Date(reminder.scheduledAt) : new Date(),
  );
  const [selection, setSelection] = useState<ReminderWhenSelection>(() =>
    reminder ? { kind: 'custom' } : { kind: 'preset', presetId: 'tomorrow' },
  );

  useEffect(() => {
    if (visible) {
      present();
    } else {
      dismiss();
    }
  }, [visible, present, dismiss]);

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
      kind,
      recurrence,
    };
    const request = reminder
      ? updateMutation.mutateAsync({ reminderId: reminder.id, input })
      : createMutation.mutateAsync(input);

    void request
      .then(onClose)
      .catch((error: unknown) => setErrorMessage(getApiErrorMessage(error)));
  }

  return (
    <Sheet
      actionLabel=""
      ref={ref}
      scrollable
      snapPoints={SNAP_POINTS}
      onDismiss={() => {
        onDismiss();
        onClose();
      }}>
      <View className="gap-6 pb-4">
        <View className="flex-row items-center gap-3.5 pt-1">
          <View className="h-[52px] w-[52px] items-center justify-center rounded-lg bg-tint-yellow">
            <Icon3D name="bloco-de-notas" size={34} />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="font-sans-extrabold text-[22px] tracking-[-0.5px] text-foreground">
              Lembrar deste item
            </Text>
            <Text className="mt-0.5 font-sans text-[14px] text-muted-foreground" numberOfLines={1}>
              {contextLabel ? `${nodeTitle} · ${contextLabel}` : nodeTitle}
            </Text>
          </View>
        </View>

        <View className="gap-2.5">
          <SectionTitle title="Para que?" variant="overline" />
          <View className="gap-2">
            {REMINDER_KIND_OPTIONS.map((option) => {
              const selected = option.kind === kind;
              return (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  className={cn(
                    'flex-row items-center gap-3 rounded-lg border-[1.5px] px-3.5 py-3 active:opacity-80',
                    selected ? 'border-primary bg-accent' : 'border-border bg-card',
                  )}
                  key={option.kind}
                  onPress={() => setKind(option.kind)}>
                  <Icon3D name={option.icon} size={30} />
                  <View className="min-w-0 flex-1">
                    <Text className="font-sans-bold text-[15px] text-foreground">
                      {option.label}
                    </Text>
                    <Text className="font-sans text-[12px] text-muted-foreground">
                      {option.description}
                    </Text>
                  </View>
                  <Radio selected={selected} />
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="gap-2.5">
          <SectionTitle title="Quando" variant="overline" />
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

        <View className="gap-2.5">
          <SectionTitle title="Repetir" variant="overline" />
          <ReminderRecurrencePicker value={recurrence} onChange={setRecurrence} />
        </View>

        <FormError message={errorMessage} />

        <View className="flex-row gap-2.5">
          <Button
            className="w-[110px]"
            disabled={pending}
            label="Cancelar"
            variant="secondary"
            onPress={onClose}
          />
          <Button
            className="flex-1"
            label={reminder ? 'Salvar lembrete' : 'Criar lembrete'}
            pending={pending}
            onPress={submit}
          />
        </View>
      </View>
    </Sheet>
  );
}
