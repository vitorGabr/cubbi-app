import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, Text, View } from 'react-native';

import { applyReminderTime } from '@/features/reminders/services/reminder-presets';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { useMountTime } from '@/shared/hooks/use-mount-time';
import { intlLocale } from '@/shared/i18n/intl';
import { useLocale } from '@/shared/i18n/use-locale';

type ReminderTimeFieldProps = {
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
};

function toReminderTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function ReminderTimeField({ value, disabled, onChange }: ReminderTimeFieldProps) {
  const { t } = useTranslation(['reminders', 'common']);
  const locale = useLocale();
  const [iosPickerVisible, setIosPickerVisible] = useState(false);
  const date = applyReminderTime(useMountTime(), value);

  function open(): void {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: date,
        mode: 'time',
        is24Hour: true,
        onDismiss: () => undefined,
        onValueChange: (_, picked) => {
          if (picked) {
            onChange(toReminderTime(picked));
          }
        },
      });
      return;
    }

    setIosPickerVisible((visible) => !visible);
  }

  return (
    <View className="rounded-xl border border-border-soft bg-card">
      <Pressable
        accessibilityLabel={t('reminders:timeField.accessibility', { value })}
        accessibilityRole="button"
        className="flex-row items-center gap-3.5 px-4 py-4 active:opacity-70"
        disabled={disabled}
        onPress={open}>
        <View className="h-10 w-10 items-center justify-center rounded-md bg-accent">
          <AppIcon colorClassName="accent-primary" name="clock" size={19} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-subhead text-foreground">
            {t('reminders:timeField.title')}
          </Text>
          <Text className="mt-0.5 font-sans text-footnote text-muted-foreground-3">
            {t('reminders:timeField.description')}
          </Text>
        </View>
        <Text className="font-sans-extrabold text-lg text-primary">{value}</Text>
      </Pressable>

      {iosPickerVisible ? (
        <DateTimePicker
          display="spinner"
          locale={intlLocale(locale)}
          mode="time"
          value={date}
          onDismiss={() => setIosPickerVisible(false)}
          onValueChange={(_, picked) => {
            if (picked) {
              onChange(toReminderTime(picked));
            }
          }}
        />
      ) : null}
    </View>
  );
}
