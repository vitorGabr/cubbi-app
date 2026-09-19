import { Text, View } from 'react-native';

import { cn } from '@/shared/lib/cn';

type StepHeadingProps = {
  title: string;
  subtitle: string;
  align?: 'left' | 'center';
};

export function StepHeading({ title, subtitle, align = 'left' }: StepHeadingProps) {
  const centered = align === 'center';
  return (
    <View className={cn('gap-1.5', centered && 'items-center')}>
      <Text
        className={cn(
          'font-sans-extrabold text-4xl leading-8 tracking-tighter text-foreground',
          centered && 'text-center',
        )}>
        {title}
      </Text>
      <Text
        className={cn(
          'font-sans text-subhead leading-5.5 text-muted-foreground',
          centered && 'text-center',
        )}>
        {subtitle}
      </Text>
    </View>
  );
}
