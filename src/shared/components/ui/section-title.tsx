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
            ? 'font-sans-extrabold text-[21px] leading-6.5 tracking-[-0.4px] text-foreground'
            : 'font-sans-bold text-footnote uppercase leading-4 tracking-wide text-muted-foreground'
        }>
        {title}
      </Text>
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onAction}>
          <Text className="font-sans-semibold text-subhead text-primary">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
