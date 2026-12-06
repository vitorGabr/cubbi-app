import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { cn } from '@/shared/lib/cn';

type TabHeaderProps = {
  title: string;
  right?: ReactNode;
  className?: string;
};

export function TabHeader({ title, right, className }: TabHeaderProps) {
  return (
    <View className={cn('min-h-11 flex-row items-center justify-between gap-3 pl-2', className)}>
      <Text
        accessibilityRole="header"
        className="min-w-0 flex-1 font-sans-semibold text-4xl leading-8.5 tracking-tight text-foreground"
        numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}
