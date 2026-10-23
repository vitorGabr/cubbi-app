import { Pressable, Text, View } from 'react-native';

import {
  describeRepeatDays,
  orderedWeekdays,
  toggleRepeatDay,
  weekdayLabel,
} from '@/features/reminders/services/reminder-repeat';
import type { ReminderWeekday } from '@/features/reminders/types/reminder.types';
import { useLocale } from '@/shared/i18n/use-locale';
import { cn } from '@/shared/lib/cn';
import { haptics } from '@/shared/lib/haptics';

type ReminderWeekdayPickerProps = {
  value: readonly ReminderWeekday[];
  onChange: (value: ReminderWeekday[]) => void;
};

export function ReminderWeekdayPicker({ value, onChange }: ReminderWeekdayPickerProps) {
  const locale = useLocale();

  return (
    <View className="gap-2.5">
      <View className="flex-row justify-between">
        {orderedWeekdays(locale).map((weekday) => {
          const selected = value.includes(weekday);

          return (
            <Pressable
              accessibilityLabel={weekdayLabel(weekday, 'wide', locale)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              className={cn(
                'h-10 w-10 items-center justify-center rounded-full',
                selected ? 'bg-primary' : 'bg-secondary active:bg-surface-tertiary',
              )}
              key={weekday}
              onPress={() => {
                haptics.selection();
                onChange(toggleRepeatDay(value, weekday));
              }}>
              <Text
                className={cn(
                  'font-sans-bold text-subhead',
                  selected ? 'text-primary-foreground' : 'text-foreground',
                )}>
                {weekdayLabel(weekday, 'narrow', locale)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text className="font-sans-semibold text-footnote text-muted-foreground">
        {describeRepeatDays(value, locale)}
      </Text>
    </View>
  );
}
