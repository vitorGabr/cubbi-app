import { Text, View } from 'react-native';

import { useFieldContext } from '@/shared/components/form/form-context';
import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Chip } from '@/shared/components/ui/chip';
import { colors } from '@/shared/design/theme';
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
      <Text className="font-sans-semibold text-[13px] text-muted-foreground">{label}</Text>
      <View className="flex-row flex-wrap gap-2">
        {options.map((option) => {
          const selected = field.state.value === option.value;

          return (
            <Chip
              accessibilityRole="radio"
              key={option.value}
              label={option.label}
              selected={selected}
              size="sm"
              start={
                option.icon ? (
                  <AppIcon
                    color={selected ? colors.primaryForeground : colors.foreground}
                    name={option.icon}
                    size={16}
                  />
                ) : undefined
              }
              onPress={() => {
                field.handleChange(option.value);
                onSelect?.(option.value);
              }}
            />
          );
        })}
      </View>
      {error ? (
        <Text className="font-sans-medium text-[13px] text-destructive-foreground">{error}</Text>
      ) : null}
    </View>
  );
}
