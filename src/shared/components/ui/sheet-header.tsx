import { Pressable, Text, View } from 'react-native';

type SheetHeaderProps = {
  title: string;
  actionLabel: string;
  onAction: () => void;
};

export function SheetHeader({ title, actionLabel, onAction }: SheetHeaderProps) {
  return (
    <View className="flex-row items-center justify-between pb-3 pt-5">
      <Text className="min-w-0 flex-1 font-sans-semibold text-body text-foreground">{title}</Text>
      <Pressable accessibilityRole="button" hitSlop={8} onPress={onAction}>
        <Text className="font-sans-semibold text-subhead text-primary">{actionLabel}</Text>
      </Pressable>
    </View>
  );
}
