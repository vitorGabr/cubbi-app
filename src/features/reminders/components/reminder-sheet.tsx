import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, Text, View } from 'react-native';

import {
  openAndroidReminderDatePicker,
  ReminderDatePicker,
} from '@/features/reminders/components/reminder-date-picker';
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
import { getDeviceTimezone } from '@/shared/lib/device-timezone';
import { reminderKindOptions } from '@/features/reminders/services/reminder-kinds';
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
import { Sheet } from '@/shared/components/ui/sheet';
import { useSheet } from '@/shared/hooks/use-sheet';
import { useMountTime } from '@/shared/hooks/use-mount-time';
import { cn } from '@/shared/lib/cn';
import { formatCompactDateTime } from '@/shared/lib/date';
import { getApiErrorMessage } from '@/shared/services/api-error';

type ReminderSheetProps = {
  visible: boolean;
  nodeId: string;
  nodeTitle: string;

  contextLabel?: string;

  reminder?: Reminder;
  onClose: () => void;
};

const SNAP_POINTS = ['92%'];

export function ReminderSheet({
  visible,
  nodeId,
  nodeTitle,
  contextLabel,
  reminder,
  onClose,
}: ReminderSheetProps) {
  const { t } = useTranslation(['reminders', 'common']);
  const { ref, present, dismiss, onDismiss } = useSheet();
  const preferencesQuery = useReminderPreferencesQuery();
  const createMutation = useCreateReminderMutation(nodeId);
  const updateMutation = useUpdateReminderMutation(nodeId);
  const reminderTime = preferencesQuery.data?.reminderTime ?? defaultReminderTime;

  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [kind, setKind] = useState<ReminderKind>(reminder?.kind ?? 'confirm');
  const [recurrence, setRecurrence] = useState<ReminderRecurrence>(reminder?.recurrence ?? 'never');
  const now = useMountTime();
  const [customDate, setCustomDate] = useState<Date>(() =>
    reminder ? new Date(reminder.scheduledAt) : now,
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

  const presets = buildReminderPresets(now, reminderTime);
  const selectedDate =
    selection.kind === 'custom'
      ? customDate
      : (presets.find((preset) => preset.id === selection.presetId)?.date ?? customDate);
  const pending = createMutation.isPending || updateMutation.isPending;
  const error = createMutation.error ?? updateMutation.error;

  function confirmCustomDate(date: Date): void {
    setCustomDate(date);
    setSelection({ kind: 'custom' });
    setDatePickerVisible(false);
  }

  function pickCustomDate(): void {
    if (Platform.OS === 'android') {
      openAndroidReminderDatePicker(selectedDate, confirmCustomDate);
      return;
    }
    setDatePickerVisible(true);
  }

  function submit(): void {
    const input = {
      scheduledAt: selectedDate.toISOString(),
      timezone: getDeviceTimezone(),
      kind,
      recurrence,
    };

    if (reminder) {
      updateMutation.mutate({ reminderId: reminder.id, input }, { onSuccess: onClose });
      return;
    }
    createMutation.mutate(input, { onSuccess: onClose });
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
          <View className="h-13 w-13 items-center justify-center rounded-lg bg-tint-yellow">
            <Icon3D name="bloco-de-notas" size={34} />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="font-sans-extrabold text-2xl tracking-tight text-foreground">
              {t('reminders:sheet.title')}
            </Text>
            <Text className="mt-0.5 font-sans text-sm text-muted-foreground" numberOfLines={1}>
              {contextLabel ? `${nodeTitle} · ${contextLabel}` : nodeTitle}
            </Text>
          </View>
        </View>

        <View className="gap-2.5">
          <SectionTitle title={t('reminders:sheet.purpose')} variant="overline" />
          <View className="gap-2">
            {reminderKindOptions().map((option) => {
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
                    <Text className="font-sans-bold text-subhead text-foreground">
                      {option.label}
                    </Text>
                    <Text className="font-sans text-xs text-muted-foreground">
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
          <SectionTitle title={t('reminders:sheet.when')} variant="overline" />
          {datePickerVisible ? (
            <ReminderDatePicker
              value={selectedDate}
              onCancel={() => setDatePickerVisible(false)}
              onConfirm={confirmCustomDate}
            />
          ) : (
            <ReminderWhenGrid
              customHint={formatCompactDateTime(customDate.toISOString())}
              presets={presets}
              selection={selection}
              onPickCustom={pickCustomDate}
              onSelectPreset={(preset) => setSelection({ kind: 'preset', presetId: preset.id })}
            />
          )}
        </View>

        <View className="gap-2.5">
          <SectionTitle title={t('reminders:sheet.repeat')} variant="overline" />
          <ReminderRecurrencePicker value={recurrence} onChange={setRecurrence} />
        </View>

        <FormError message={error ? getApiErrorMessage(error) : undefined} />

        <View className="flex-row gap-2.5">
          <Button
            className="w-27.5"
            disabled={pending}
            label={t('common:cancel')}
            variant="secondary"
            onPress={onClose}
          />
          <Button
            className="flex-1"
            label={reminder ? t('reminders:sheet.save') : t('reminders:sheet.create')}
            pending={pending}
            onPress={submit}
          />
        </View>
      </View>
    </Sheet>
  );
}
