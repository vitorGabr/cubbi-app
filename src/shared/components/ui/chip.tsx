import { Pressable, type PressableProps, Text } from 'react-native';

import { cn } from '@/shared/lib/cn';

type ChipProps = Omit<PressableProps, 'children'> & {
  label: string;
  selected?: boolean;
  /** Visual tracejado, usado para ações do tipo "+ Novo". */
  dashed?: boolean;
  size?: 'sm' | 'md';
  className?: string;
};

export function Chip({
  label,
  selected = false,
  dashed = false,
  size = 'sm',
  className,
  ...props
}: ChipProps) {
  return (
    <Pressable
      accessibilityState={{ selected }}
      className={cn(
        'rounded-full border active:opacity-70',
        size === 'sm' ? 'px-3.5 py-2' : 'px-4 py-2.5',
        selected
          ? 'border-primary bg-primary'
          : dashed
            ? 'border-dashed border-border-strong bg-white'
            : 'border-border bg-white',
        className,
      )}
      {...props}>
      <Text
        className={cn(
          'font-sans-semibold text-[13px]',
          selected ? 'text-white' : 'text-muted-foreground',
        )}>
        {label}
      </Text>
    </Pressable>
  );
}
