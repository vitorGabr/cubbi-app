import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { useCSSVariable, useUniwind } from 'uniwind';

import { Button } from '@/shared/components/ui/button';
import { useMountTime } from '@/shared/hooks/use-mount-time';
import { intlLocale } from '@/shared/i18n/intl';
import { useLocale } from '@/shared/i18n/use-locale';

export function openAndroidReminderDatePicker(
  value: Date,
  onConfirm: (date: Date) => void,
  pickTime = true,
): void {
  DateTimePickerAndroid.open({
    value,
    mode: 'date',
    minimumDate: new Date(),
    onValueChange: (_dateEvent, pickedDate) => {
      if (!pickedDate) {
        return;
      }

      if (!pickTime) {
        onConfirm(pickedDate);
        return;
      }

      DateTimePickerAndroid.open({
        value: pickedDate,
        mode: 'time',
        is24Hour: true,
        onValueChange: (_timeEvent, pickedTime) => {
          if (!pickedTime) {
            return;
          }

          const result = new Date(pickedDate);
          result.setHours(pickedTime.getHours(), pickedTime.getMinutes(), 0, 0);
          onConfirm(result);
        },
      });
    },
  });
}

type ReminderDatePickerProps = {
  value: Date;
  mode?: 'date' | 'datetime';
  title?: string;
  onConfirm: (date: Date) => void;
  onCancel: () => void;
};

export function ReminderDatePicker({
  value,
  mode = 'datetime',
  title,
  onConfirm,
  onCancel,
}: ReminderDatePickerProps) {
  const { t } = useTranslation(['reminders', 'common']);
  const locale = useLocale();
  const foregroundColor = useCSSVariable('--color-foreground') as string;
  const [draft, setDraft] = useState(value);
  const now = useMountTime();
  const { theme } = useUniwind();

  return (
    <View className="gap-3 rounded-xl border border-border bg-background p-4">
      <Text className="font-sans-bold text-body text-foreground">
        {title ?? t('reminders:datePicker.title')}
      </Text>

      <DateTimePicker
        display="spinner"
        locale={intlLocale(locale)}
        minimumDate={now}
        mode={mode}
        textColor={foregroundColor}
        themeVariant={theme}
        value={draft}
        onDismiss={onCancel}
        onValueChange={(_dateEvent, pickedDate) => {
          if (pickedDate) {
            setDraft(pickedDate);
          }
        }}
      />

      <View className="flex-row gap-3">
        <Button
          className="flex-1"
          label={t('common:cancel')}
          variant="secondary"
          onPress={onCancel}
        />
        <Button
          className="flex-1"
          label={t('reminders:datePicker.done')}
          onPress={() => onConfirm(draft)}
        />
      </View>
    </View>
  );
}
