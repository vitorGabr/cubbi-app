import { Pressable, Text, View } from 'react-native';

import { cn } from '@/shared/lib/cn';
import { haptics } from '@/shared/lib/haptics';

type SegmentedControlProps<Value extends string> = {
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
};

export function SegmentedControl<Value extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<Value>) {
  return (
    <View accessibilityRole="radiogroup" className="flex-row gap-1 rounded-md bg-secondary p-1">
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
