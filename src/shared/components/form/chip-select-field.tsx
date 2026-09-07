import { Chip } from 'panelui-native/components/chip';
import { Field } from 'panelui-native/components/field';
import { View } from 'react-native';

import { useFieldContext } from '@/shared/components/form/form-context';
import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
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
    <Field invalid={!!error}>
      <Field.Set>
        <Field.Legend variant="label">{label}</Field.Legend>
        <View className="flex-row flex-wrap gap-2">
          {options.map((option) => {
            const selected = field.state.value === option.value;

            return (
              <Chip
                accessibilityRole="radio"
                key={option.value}
                selected={selected}
                size="sm"
                start={option.icon ? <AppIcon name={option.icon} size={16} /> : undefined}
                variant="outline"
                onPress={() => {
                  field.handleChange(option.value);
                  onSelect?.(option.value);
                }}>
                {option.label}
              </Chip>
            );
          })}
        </View>
      </Field.Set>
      <Field.Error>{error}</Field.Error>
    </Field>
  );
}
