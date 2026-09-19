import { Text, View } from 'react-native';

import { useFieldContext } from '@/shared/components/form/form-context';
import { Switch } from '@/shared/components/ui/switch';

type SwitchFieldProps = {
  label: string;
  hint?: string;
};

export function SwitchField({ label, hint }: SwitchFieldProps) {
  const field = useFieldContext<boolean>();

  return (
    <View className="flex-row items-center gap-3 rounded-xl border border-border-soft bg-card px-4 py-3">
      <View className="min-w-0 flex-1">
        <Text className="font-sans-semibold text-subhead text-foreground">{label}</Text>
        {hint ? (
          <Text className="mt-0.5 font-sans text-footnote text-muted-foreground">{hint}</Text>
        ) : null}
      </View>
      <Switch
        accessibilityHint={hint}
        accessibilityLabel={label}
        value={field.state.value}
        onValueChange={field.handleChange}
      />
    </View>
  );
}
