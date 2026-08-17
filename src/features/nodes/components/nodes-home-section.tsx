import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

type NodesHomeSectionProps = {
  title: string;
  actionLabel: string;
  onAction: () => void;
  children: ReactNode;
};

export function NodesHomeSection({
  title,
  actionLabel,
  onAction,
  children,
}: NodesHomeSectionProps) {
  return (
    <View className="gap-3.5">
      <View className="flex-row items-center justify-between gap-4">
        <Text className="min-w-0 flex-1 font-sans-extrabold text-[20px] text-foreground">
          {title}
        </Text>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onAction}>
          <Text className="font-sans-bold text-sm text-accent-foreground">{actionLabel}</Text>
        </Pressable>
      </View>
      {children}
    </View>
  );
}
