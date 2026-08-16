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
    <View className="flex-row items-center gap-4 rounded-lg border border-border-soft bg-white p-4">
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="font-sans-bold text-[15px] text-foreground">{label}</Text>
        {hint ? (
          <Text className="font-sans text-xs leading-[18px] text-muted-foreground-3">{hint}</Text>
        ) : null}
      </View>
      <Switch
        accessibilityLabel={label}
        thumbColor={colors.card}
        trackColor={{ false: colors.border, true: colors.primary }}
        value={field.state.value}
        onValueChange={field.handleChange}
      />
    </View>
  );
}
