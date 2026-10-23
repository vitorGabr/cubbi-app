import DateTimePicker from '@react-native-community/datetimepicker';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { useReminderTimePicker } from '@/features/reminders/hooks/use-reminder-time-picker';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { intlLocale } from '@/shared/i18n/intl';
import { useLocale } from '@/shared/i18n/use-locale';

type ReminderTimeFieldProps = {
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
};

export function ReminderTimeField({ value, disabled, onChange }: ReminderTimeFieldProps) {
  const { t } = useTranslation(['reminders', 'common']);
  const locale = useLocale();
  const picker = useReminderTimePicker(value, onChange);

  return (
    <View className="rounded-xl border border-border-soft bg-card">
      <Pressable
        accessibilityLabel={t('reminders:timeField.accessibility', { value })}
        accessibilityRole="button"
        className="flex-row items-center gap-3.5 px-4 py-4 active:opacity-70"
        disabled={disabled}
        onPress={picker.open}>
        <View className="h-10 w-10 items-center justify-center rounded-md bg-accent">
          <AppIcon colorClassName="accent-primary" name="clock" size={20} />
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

      {picker.iosPickerVisible ? (
        <DateTimePicker
          display="spinner"
          locale={intlLocale(locale)}
          mode="time"
          value={picker.date}
          onDismiss={picker.closeIosPicker}
          onValueChange={(_, picked) => picker.pick(picked)}
        />
      ) : null}
    </View>
  );
}
