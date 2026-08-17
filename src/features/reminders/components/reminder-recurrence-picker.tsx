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

/** Controle segmentado do mockup: trilho cinza com a opção ativa em branco. */
export function ReminderRecurrencePicker({ value, onChange }: ReminderRecurrencePickerProps) {
  return (
    <View className="flex-row rounded-lg bg-background p-1">
      {options.map((option) => {
        const selected = option.value === value;

        return (
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            className={cn(
              'flex-1 items-center justify-center rounded-md py-3',
              selected && 'bg-white',
            )}
            key={option.value}
            style={selected ? { boxShadow: '0 1px 3px rgba(15, 23, 42, 0.08)' } : undefined}
            onPress={() => onChange(option.value)}>
            <Text
              className={cn(
                'text-[15px]',
                selected
                  ? 'font-sans-bold text-foreground'
                  : 'font-sans-semibold text-muted-foreground-3',
              )}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
