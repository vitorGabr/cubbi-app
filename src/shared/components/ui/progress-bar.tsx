import { View } from 'react-native';

import { cn } from '@/shared/lib/cn';

type ProgressBarProps = {
  value: number;

  variant?: 'primary' | 'inverse';
  className?: string;
};

export function ProgressBar({ value, variant = 'primary', className }: ProgressBarProps) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      className={cn(
        'h-1.5 overflow-hidden rounded-full',
        variant === 'inverse' ? 'bg-white/30' : 'bg-border',
        className,
      )}>
      <View
        className={cn('h-full rounded-full', variant === 'inverse' ? 'bg-white' : 'bg-primary')}
        style={{ width: `${percent}%` }}
      />
    </View>
  );
}
