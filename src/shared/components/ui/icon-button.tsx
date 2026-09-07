import { Pressable, type PressableProps } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

type IconButtonVariant = 'secondary' | 'floating' | 'ghost' | 'primary';
type IconButtonSize = 'sm' | 'md' | 'lg';

type IconButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  icon: AppIconName;
  accessibilityLabel: string;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  color?: string;
  className?: string;
};

// `secondary` é o círculo cinza do voltar/fechar; `floating` é o branco com sombra sobre
// o hero do detalhe do item; `primary` é o quadrado verde de ação (lápis ao lado do CTA).
const variantClasses: Record<IconButtonVariant, string> = {
  secondary: 'rounded-full bg-secondary active:bg-surface-tertiary',
  floating: 'rounded-full bg-card shadow-float active:bg-secondary',
  ghost: 'rounded-full bg-transparent active:bg-secondary',
  primary: 'rounded-lg bg-secondary active:bg-surface-tertiary',
};

const sizeClasses: Record<IconButtonSize, string> = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-[54px] w-[54px]',
};

const iconSizes: Record<IconButtonSize, number> = { sm: 16, md: 20, lg: 22 };

export function IconButton({
  icon,
  variant = 'secondary',
  size = 'md',
  color = colors.foreground,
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
      <AppIcon color={color} name={icon} size={iconSizes[size]} />
    </Pressable>
  );
}
