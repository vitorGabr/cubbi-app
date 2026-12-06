import type { ReactNode } from 'react';
import { Pressable, type PressableProps, Text } from 'react-native';

import { cn } from '@/shared/lib/cn';

type ChipProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  selected?: boolean;
  dashed?: boolean;
  size?: 'sm' | 'md' | 'lg';
  start?: ReactNode;
  className?: string;
};

export function Chip({
  label,
  selected = false,
  dashed = false,
  size = 'md',
  start,
  className,
  disabled,
  ...props
}: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: !!disabled }}
      disabled={disabled}
      className={cn(
        'flex-row items-center justify-center gap-1.5 rounded-full',
        size === 'lg' ? 'h-11 px-5' : size === 'md' ? 'h-9 px-4' : 'h-8 px-3.5',
        selected ? 'bg-foreground' : 'border border-border bg-transparent active:bg-secondary',
        dashed && !selected && 'border border-dashed border-border-strong bg-card',
        disabled && 'opacity-50',
        className,
      )}
      {...props}>
      {start}
      <Text
        className={cn(
          selected ? 'font-sans-semibold' : 'font-sans-medium',
          size === 'sm' ? 'text-footnote' : 'text-sm',
          selected ? 'text-background' : 'text-foreground',
        )}>
        {label}
      </Text>
    </Pressable>
  );
}
