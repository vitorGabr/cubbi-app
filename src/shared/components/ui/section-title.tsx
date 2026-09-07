import { Pressable, Text, View } from 'react-native';

import { cn } from '@/shared/lib/cn';

type SectionTitleProps = {
  title: string;
  /** `heading` é o título grande da Home; `overline` é o rótulo em caixa alta das listas. */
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
            ? 'font-sans-extrabold text-[21px] leading-[26px] tracking-[-0.4px] text-foreground'
            : 'font-sans-bold text-[13px] uppercase leading-4 tracking-[0.3px] text-muted-foreground'
        }>
        {title}
      </Text>
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onAction}>
          <Text className="font-sans-semibold text-[15px] text-primary">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
