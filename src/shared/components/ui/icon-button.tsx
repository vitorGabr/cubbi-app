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
  camera:
    'rounded-full border border-primary-foreground/20 bg-foreground/60 active:bg-foreground/80',
  secondary: 'rounded-full border border-border bg-input active:bg-secondary',
  floating: 'rounded-full border border-border bg-card active:bg-secondary',
  ghost: 'rounded-full bg-transparent active:bg-secondary',
  primary: 'rounded-full bg-secondary active:bg-surface-tertiary',
  filled: 'rounded-full bg-primary active:bg-primary-strong',
};

const sizeClasses: Record<IconButtonSize, string> = {
  sm: 'h-8 w-8',
  md: 'h-11 w-11',
  lg: 'h-[54px] w-[54px]',
};

const iconSizes: Record<IconButtonSize, number> = { sm: 16, md: 20, lg: 22 };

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
      />
    </Pressable>
  );
}
