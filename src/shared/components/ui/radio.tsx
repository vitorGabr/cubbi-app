import { View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { cn } from '@/shared/lib/cn';

type RadioProps = {
  selected: boolean;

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
        'h-5.5 w-5.5 items-center justify-center rounded-full',
        selected ? 'bg-primary' : 'border-[1.5px] border-border-strong bg-card',
        className,
      )}>
      {selected ? (
        <AppIcon
          colorClassName="accent-primary-foreground"
          name="check"
          size={12}
          strokeWidth={3}
        />
      ) : null}
    </View>
  );
}
