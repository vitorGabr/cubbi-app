import { Pressable, Text, View } from 'react-native';

import type { ReminderRecurrence } from '@/features/reminders/types/reminder.types';
import { cn } from '@/shared/lib/cn';

const options: { value: ReminderRecurrence; label: string }[] = [
  { value: 'never', label: 'Nunca' },
  { value: 'monthly', label: 'Mensal' },
  { value: 'yearly', label: 'Anual' },
];

type ReminderRecurrencePickerProps = {
  value: ReminderRecurrence;
  onChange: (value: ReminderRecurrence) => void;
};

/** Controle segmentado: trilho cinza com a opção ativa em branco. */
export function ReminderRecurrencePicker({ value, onChange }: ReminderRecurrencePickerProps) {
  return (
    <View className="flex-row gap-1 rounded-md bg-secondary p-1">
      {options.map((option) => {
        const selected = option.value === value;

        return (
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            className={cn(
              'flex-1 items-center justify-center rounded-sm py-2.5',
              selected && 'bg-card shadow-card',
            )}
            key={option.value}
            onPress={() => onChange(option.value)}>
            <Text
              className={cn(
                'text-[14px]',
                selected
                  ? 'font-sans-bold text-foreground'
                  : 'font-sans-semibold text-muted-foreground',
              )}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
