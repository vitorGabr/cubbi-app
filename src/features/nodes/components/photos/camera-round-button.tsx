import { Pressable } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { cn } from '@/shared/lib/cn';

type CameraRoundButtonProps = {
  accessibilityLabel: string;
  icon: 'close' | 'flip-camera';
  size?: 'sm' | 'md';
  onPress: () => void;
};

export function CameraRoundButton({
  accessibilityLabel,
  icon,
  size = 'md',
  onPress,
}: CameraRoundButtonProps) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      className={cn(
        'items-center justify-center rounded-full bg-white/15 active:bg-white/25',
        size === 'sm' ? 'h-8.5 w-8.5' : 'h-10 w-10',
      )}
      hitSlop={6}
      onPress={onPress}>
      <AppIcon color="#FFFFFF" name={icon} size={size === 'sm' ? 16 : 18} />
    </Pressable>
  );
}
