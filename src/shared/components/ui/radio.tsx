import { View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

type RadioProps = {
  selected: boolean;
  /** `check` é o círculo verde com ✓ (escolher ambiente); `dot` é o anel com ponto (planos). */
  variant?: 'check' | 'dot';
  className?: string;
};

export function Radio({ selected, variant = 'check', className }: RadioProps) {
  if (variant === 'dot') {
    return (
      <View
        className={cn(
          'h-6 w-6 items-center justify-center rounded-full border-[1.5px]',
          selected ? 'border-primary bg-primary' : 'border-border-strong bg-card',
          className,
        )}>
        {selected ? <View className="h-2.5 w-2.5 rounded-full bg-card" /> : null}
      </View>
    );
  }

  return (
    <View
      className={cn(
        'h-[22px] w-[22px] items-center justify-center rounded-full',
        selected ? 'bg-primary' : 'border-[1.5px] border-border-strong bg-card',
        className,
      )}>
      {selected ? (
        <AppIcon color={colors.primaryForeground} name="check" size={13} strokeWidth={3} />
      ) : null}
    </View>
  );
}
