import { Switch, Text, View } from 'react-native';

import { useFieldContext } from '@/shared/components/form/form-context';
import { colors } from '@/shared/design/theme';

type SwitchFieldProps = {
  label: string;
  hint?: string;
};

export function SwitchField({ label, hint }: SwitchFieldProps) {
  const field = useFieldContext<boolean>();

  return (
    <View className="flex-row items-center gap-4 rounded-card border border-line-soft bg-white p-4">
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="font-jakarta-bold text-[15px] text-ink">{label}</Text>
        {hint && (
          <Text className="font-jakarta text-xs leading-[18px] text-subtle">{hint}</Text>
        )}
      </View>
      <Switch
        accessibilityLabel={label}
        thumbColor={colors.surface}
        trackColor={{ false: colors.line, true: colors.brand }}
        value={field.state.value}
        onValueChange={field.handleChange}
      />
    </View>
  );
}
