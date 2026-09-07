import type { PropsWithChildren } from 'react';
import { Pressable, type PressableProps, View } from 'react-native';

import { cn } from '@/shared/lib/cn';

type CardVariant = 'elevated' | 'outlined' | 'filled' | 'accent';

type CardProps = PropsWithChildren<{
  variant?: CardVariant;
  className?: string;
  onPress?: PressableProps['onPress'];
  accessibilityLabel?: string;
}>;

// `elevated` é o card branco com borda suave e sombra (listas da Home e do Mais);
// `filled` é o bloco cinza (observação); `accent` o verde lavado ("TÁ EM", item salvo).
const variantClasses: Record<CardVariant, string> = {
  elevated: 'rounded-xl border border-border-soft bg-card shadow-card',
  outlined: 'rounded-xl border border-border bg-card',
  filled: 'rounded-lg bg-inset',
  accent: 'rounded-2xl bg-accent',
};

export function Card({ variant = 'elevated', className, onPress, children, ...props }: CardProps) {
  const classes = cn('overflow-hidden', variantClasses[variant], className);

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        className={cn(classes, 'active:opacity-80')}
        onPress={onPress}
        {...props}>
        {children}
      </Pressable>
    );
  }

  return (
    <View className={classes} {...props}>
      {children}
    </View>
  );
}
