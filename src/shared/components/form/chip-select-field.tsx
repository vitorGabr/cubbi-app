import { Text, View } from 'react-native';

import { useFieldContext } from '@/shared/components/form/form-context';
import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Chip } from '@/shared/components/ui/chip';
import { firstFormError } from '@/shared/lib/form-errors';
import { haptics } from '@/shared/lib/haptics';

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
      <Text className="font-sans-semibold text-footnote text-muted-foreground">{label}</Text>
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
                    colorClassName={selected ? 'accent-primary-foreground' : 'accent-foreground'}
                    name={option.icon}
                    size={16}
                  />
                ) : undefined
              }
              onPress={() => {
                if (!selected) {
                  haptics.selection();
                }
                field.handleChange(option.value);
                onSelect?.(option.value);
              }}
            />
          );
        })}
      </View>
      {error ? (
        <Text className="font-sans-medium text-footnote text-destructive-foreground">{error}</Text>
      ) : null}
    </View>
  );
}
