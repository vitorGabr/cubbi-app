import { Pressable, Text, View } from 'react-native';

import { cn } from '@/shared/lib/cn';
import { haptics } from '@/shared/lib/haptics';

type SegmentedControlProps<Value extends string> = {
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
  fill?: boolean;
  className?: string;
};

export function SegmentedControl<Value extends string>({
  options,
  value,
  onChange,
  fill = true,
  className,
}: SegmentedControlProps<Value>) {
  return (
    <View
      accessibilityRole="radiogroup"
      className={cn('flex-row gap-1.5 rounded-full bg-card p-1', !fill && 'self-start', className)}>
      {options.map((option) => {
        const selected = option.value === value;

        return (
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            className={cn(
              'h-9 items-center justify-center rounded-full px-4.5',
              fill && 'flex-1',
              selected && 'bg-segment',
            )}
            key={option.value}
            onPress={() => {
              if (!selected) {
                haptics.selection();
              }
              onChange(option.value);
            }}>
            <Text
              className={cn(
                'text-sm',
                selected
                  ? 'font-sans-semibold text-foreground'
                  : 'font-sans-medium text-muted-foreground',
              )}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
