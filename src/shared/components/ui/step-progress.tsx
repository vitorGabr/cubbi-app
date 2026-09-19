import { Text, View } from 'react-native';

import { cn } from '@/shared/lib/cn';

type StepProgressProps = {
  current: number;
  total: number;
  className?: string;
};

export function StepProgress({ current, total, className }: StepProgressProps) {
  return (
    <View
      accessibilityLabel={`Passo ${current} de ${total}`}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 1, max: total, now: current }}
      className={cn('flex-row items-center justify-between', className)}>
      <View className="flex-row gap-1.5">
        {Array.from({ length: total }, (_, index) => (
          <View
            key={index}
            className={cn('h-1 w-7 rounded-full', index < current ? 'bg-primary' : 'bg-border')}
          />
        ))}
      </View>
      <Text className="font-sans-semibold text-[13px] text-muted-foreground-3">
        {current} de {total}
      </Text>
    </View>
  );
}
