import { View } from 'react-native';

import { cn } from '@/shared/lib/cn';

type ProgressBarProps = {
  /** Entre 0 e 1. Valores fora do intervalo são limitados. */
  value: number;
  /** `inverse` é a barra branca translúcida sobre o card verde do plano. */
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
