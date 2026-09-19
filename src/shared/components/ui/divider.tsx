import { Text, View } from 'react-native';

import { cn } from '@/shared/lib/cn';

export function Divider({ label, className }: { label?: string; className?: string }) {
  if (!label) {
    return <View className={cn('h-px bg-border', className)} />;
  }

  return (
    <View className={cn('flex-row items-center gap-3', className)}>
      <View className="h-px flex-1 bg-border" />
      <Text className="font-sans-semibold text-footnote text-muted-foreground-3">{label}</Text>
      <View className="h-px flex-1 bg-border" />
    </View>
  );
}
