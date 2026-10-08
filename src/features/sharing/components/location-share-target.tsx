import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Spinner } from '@/shared/components/ui/spinner';
import { cn } from '@/shared/lib/cn';

type LocationShareTargetProps = {
  label: string;
  icon: ReactNode;
  highlighted?: boolean;
  pending?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

export function LocationShareTarget({
  label,
  icon,
  highlighted = false,
  pending = false,
  disabled = false,
  onPress,
}: LocationShareTargetProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled, busy: pending }}
      className="w-1/4 items-center gap-1.5 active:opacity-70"
      disabled={disabled || pending}
      onPress={onPress}>
      <View
        className={cn(
          'h-14 w-14 items-center justify-center rounded-xl',
          highlighted ? 'bg-primary' : 'bg-secondary',
          disabled && 'opacity-60',
        )}>
        {pending ? <Spinner colorClassName="accent-primary-foreground" size="sm" /> : icon}
      </View>
      <Text className="font-sans-semibold text-xs text-foreground" numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}
