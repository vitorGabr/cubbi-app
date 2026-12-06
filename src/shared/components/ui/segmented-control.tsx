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
    <View accessibilityRole="radiogroup" className="flex-row gap-1 rounded-full bg-input p-1">
      {options.map((option) => {
        const selected = option.value === value;

        return (
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            className={cn(
              'h-9 flex-1 items-center justify-center rounded-full px-4',
              selected && 'bg-pill',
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
                  ? 'font-sans-semibold text-pill-foreground'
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
