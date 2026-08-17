import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { applyReminderTime } from '@/features/reminders/services/reminder-presets';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';

type ReminderTimeFieldProps = {
  /** `HH:mm`, o mesmo formato que a API guarda. */
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
};

function toReminderTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/** Linha tocável que abre o relógio nativo e devolve o horário como `HH:mm`. */
export function ReminderTimeField({ value, disabled, onChange }: ReminderTimeFieldProps) {
  const [iosPickerVisible, setIosPickerVisible] = useState(false);
  const date = applyReminderTime(new Date(), value);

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
    <View className="rounded-xl border border-border-soft bg-white">
      <Pressable
        accessibilityLabel={`Horário padrão dos lembretes: ${value}`}
        accessibilityRole="button"
        className="flex-row items-center gap-3.5 px-4 py-4 active:opacity-70"
        disabled={disabled}
        onPress={open}>
        <View className="h-10 w-10 items-center justify-center rounded-md bg-accent">
          <AppIcon color={colors.primary} name="clock" size={19} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-[15px] text-foreground">Horário padrão</Text>
          <Text className="mt-0.5 font-sans text-[13px] text-muted-foreground-3">
            usado nos atalhos "Hoje", "Amanhã" e "Próxima semana"
          </Text>
        </View>
        <Text className="font-sans-extrabold text-[18px] text-primary">{value}</Text>
      </Pressable>

      {iosPickerVisible ? (
        <DateTimePicker
          display="spinner"
          locale="pt-BR"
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
