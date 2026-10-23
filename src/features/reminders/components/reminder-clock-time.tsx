import DateTimePicker from '@react-native-community/datetimepicker';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import { useCSSVariable, useUniwind } from 'uniwind';

import { useReminderTimePicker } from '@/features/reminders/hooks/use-reminder-time-picker';
import { intlLocale } from '@/shared/i18n/intl';
import { useLocale } from '@/shared/i18n/use-locale';

type ReminderClockTimeProps = {
  value: string;
  onChange: (value: string) => void;
};

export function ReminderClockTime({ value, onChange }: ReminderClockTimeProps) {
  const { t } = useTranslation(['reminders', 'common']);
  const locale = useLocale();
  const foregroundColor = useCSSVariable('--color-foreground') as string;
  const { theme } = useUniwind();
  const picker = useReminderTimePicker(value, onChange);

  return (
    <View className="rounded-xl border border-border-soft bg-card">
      <Pressable
        accessibilityHint={t('reminders:clock.hint')}
        accessibilityLabel={t('reminders:clock.accessibility', { value })}
        accessibilityRole="button"
        className="items-center px-4 pb-4 pt-3 active:opacity-70"
        onPress={picker.open}>
        <Text className="font-sans-extrabold text-7xl leading-20 tracking-tightest text-foreground">
          {value}
        </Text>
        <Text className="mt-1 font-sans text-footnote text-muted-foreground">
          {t('reminders:clock.hint')}
        </Text>
      </Pressable>

      {picker.iosPickerVisible ? (
        <DateTimePicker
          display="spinner"
          locale={intlLocale(locale)}
          mode="time"
          textColor={foregroundColor}
          themeVariant={theme}
          value={picker.date}
          onDismiss={picker.closeIosPicker}
          onValueChange={(_, picked) => picker.pick(picked)}
        />
      ) : null}
    </View>
  );
}
