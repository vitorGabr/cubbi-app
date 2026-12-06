import { Text, View } from 'react-native';

import { cn } from '@/shared/lib/cn';

type BadgeVariant = 'neutral' | 'accent' | 'destructive' | 'warning' | 'inverse';

type BadgeProps = {
  label: string;
  variant?: BadgeVariant;
  className?: string;
};

const containerClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-secondary',
  accent: 'bg-accent',
  destructive: 'bg-destructive',
  warning: 'bg-warning-soft',
  inverse: 'bg-foreground',
};

const labelClasses: Record<BadgeVariant, string> = {
  neutral: 'text-muted-foreground',
  accent: 'text-accent-foreground',
  destructive: 'text-destructive-solid-foreground',
  warning: 'text-warning-foreground',
  inverse: 'text-background',
};

export function Badge({ label, variant = 'neutral', className }: BadgeProps) {
  return (
    <View
      className={cn('self-start rounded-full px-2.5 py-1', containerClasses[variant], className)}>
      <Text className={cn('font-sans-semibold text-xs leading-4', labelClasses[variant])}>
        {label}
      </Text>
    </View>
  );
}
