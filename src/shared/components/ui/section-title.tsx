import { Pressable, Text, View } from 'react-native';

import { cn } from '@/shared/lib/cn';

type SectionTitleProps = {
  title: string;

  variant?: 'heading' | 'overline';
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
};

export function SectionTitle({
  title,
  variant = 'heading',
  actionLabel,
  onAction,
  className,
}: SectionTitleProps) {
  return (
    <View className={cn('flex-row items-baseline justify-between', className)}>
      <Text
        className={
          variant === 'heading'
            ? 'font-sans-semibold text-subhead leading-5 text-foreground'
            : 'font-sans text-footnote leading-4 text-muted-foreground'
        }>
        {title}
      </Text>
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onAction}>
          <Text className="font-sans text-sm text-muted-foreground">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
