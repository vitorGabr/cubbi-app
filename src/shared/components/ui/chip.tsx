import { Pressable, type PressableProps, Text } from 'react-native';

import { classNames } from '@/shared/lib/class-names';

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
      className={classNames(
        'rounded-full border active:opacity-70',
        size === 'sm' ? 'px-3.5 py-2' : 'px-4 py-2.5',
        selected
          ? 'border-brand bg-brand'
          : dashed
            ? 'border-dashed border-line-strong bg-white'
            : 'border-line bg-white',
        className,
      )}
      {...props}>
      <Text
        className={classNames(
          'font-jakarta-semibold text-[13px]',
          selected ? 'text-white' : 'text-label',
        )}>
        {label}
      </Text>
    </Pressable>
  );
}
