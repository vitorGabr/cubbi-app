import { Text, View } from 'react-native';

import { classNames } from '@/shared/lib/class-names';

/** Régua horizontal com rótulo centralizado ("ou", "ou descreva"). */
export function Divider({ label, className }: { label?: string; className?: string }) {
  if (!label) {
    return <View className={classNames('h-px bg-line', className)} />;
  }

  return (
    <View className={classNames('flex-row items-center gap-3', className)}>
      <View className="h-px flex-1 bg-line" />
      <Text className="font-jakarta-semibold text-xs text-subtle">{label}</Text>
      <View className="h-px flex-1 bg-line" />
    </View>
  );
}
