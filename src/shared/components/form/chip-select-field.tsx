import { Pressable, Text, View } from 'react-native';

import { useFieldContext } from '@/shared/components/form/form-context';
import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';
import { firstFormError } from '@/shared/lib/form-errors';

export type ChipSelectOption<TValue extends string> = {
  value: TValue;
  label: string;
  icon?: AppIconName;
};

type ChipSelectFieldProps<TValue extends string> = {
  label: string;
  options: readonly ChipSelectOption<TValue>[];
  onSelect?: (value: TValue) => void;
};

export function ChipSelectField<TValue extends string>({
  label,
  options,
  onSelect,
}: ChipSelectFieldProps<TValue>) {
  const field = useFieldContext<TValue>();
  const error = firstFormError(field.state.meta.errors);

  return (
    <View className="gap-2">
      <Text className="font-sans-bold text-[13px] text-muted-foreground">{label}</Text>
      <View className="flex-row flex-wrap gap-2">
        {options.map((option) => {
          const selected = field.state.value === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              className={cn(
                'flex-row items-center gap-2 rounded-full border px-4 py-2.5 active:opacity-75',
                selected ? 'border-primary bg-primary' : 'border-border bg-white',
              )}
              onPress={() => {
                field.handleChange(option.value);
                onSelect?.(option.value);
              }}>
              {option.icon ? (
                <AppIcon
                  color={selected ? colors.primaryForeground : colors.mutedForeground}
                  name={option.icon}
                  size={16}
                />
              ) : null}
              <Text
                className={cn(
                  'font-sans-semibold text-[13px]',
                  selected ? 'text-white' : 'text-muted-foreground',
                )}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          className="font-sans-medium text-[13px] text-destructive">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
