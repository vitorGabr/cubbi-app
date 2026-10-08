import { Text, View } from 'react-native';

import { Switch } from '@/shared/components/ui/switch';

type LendToggleRowProps = {
  title: string;
  hint: string;
  value: boolean;
  onChange: (value: boolean) => void;
};

export function LendToggleRow({ title, hint, value, onChange }: LendToggleRowProps) {
  return (
    <View className="min-h-14 flex-row items-center gap-3 py-2">
      <View className="min-w-0 flex-1">
        <Text className="font-sans-semibold text-subhead text-foreground">{title}</Text>
        <Text className="font-sans text-footnote text-muted-foreground">{hint}</Text>
      </View>
      <Switch accessibilityLabel={title} value={value} onValueChange={onChange} />
    </View>
  );
}
