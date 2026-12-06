import { Pressable, type PressableProps } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { cn } from '@/shared/lib/cn';

type IconButtonVariant = 'secondary' | 'floating' | 'ghost' | 'primary' | 'filled' | 'camera';
type IconButtonSize = 'sm' | 'md' | 'lg';

type IconButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  icon: AppIconName;
  accessibilityLabel: string;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  color?: string;
  colorClassName?: string;
  className?: string;
};

const variantClasses: Record<IconButtonVariant, string> = {
  camera: 'rounded-full border border-white/20 bg-black/45 active:bg-black/65',
  secondary: 'rounded-full border border-border bg-card active:bg-secondary',
  floating: 'rounded-full border border-border bg-card active:bg-secondary',
  ghost: 'rounded-full bg-transparent active:bg-card',
  primary: 'rounded-full bg-secondary active:bg-surface-tertiary',
  filled: 'rounded-full bg-primary active:opacity-85',
};

const sizeClasses: Record<IconButtonSize, string> = {
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-14 w-14',
};

const iconSizes: Record<IconButtonSize, number> = { sm: 18, md: 22, lg: 24 };

export function IconButton({
  icon,
  variant = 'secondary',
  size = 'md',
  color,
  colorClassName,
  className,
  disabled,
  ...props
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={6}
      className={cn(
        'items-center justify-center',
        sizeClasses[size],
        variantClasses[variant],
        disabled && 'opacity-50',
        className,
      )}
      {...props}>
      <AppIcon
        color={color}
        colorClassName={
          colorClassName ?? (variant === 'filled' ? 'accent-primary-foreground' : undefined)
        }
        name={icon}
        size={iconSizes[size]}
        strokeWidth={1.9}
      />
    </Pressable>
  );
}
