import type { ReactNode } from 'react';
import { Pressable, type PressableProps, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Spinner } from '@/shared/components/ui/spinner';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'inverse'
  | 'link';
export type ButtonSize = 'sm' | 'md' | 'lg';

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Ícone flat à esquerda do rótulo. */
  icon?: AppIconName;
  /** Qualquer conteúdo à esquerda (ícone 3D, logo do Google...). Tem prioridade sobre `icon`. */
  leading?: ReactNode;
  pending?: boolean;
  className?: string;
  labelClassName?: string;
};

const containerClasses: Record<ButtonVariant, string> = {
  primary: 'bg-primary active:bg-primary-strong',
  secondary: 'bg-secondary active:bg-surface-tertiary',
  outline: 'border-[1.5px] border-border bg-card active:bg-secondary',
  ghost: 'bg-transparent active:bg-secondary',
  danger: 'bg-destructive active:opacity-90',
  inverse: 'bg-white active:opacity-90',
  link: 'bg-transparent',
};

const labelClasses: Record<ButtonVariant, string> = {
  primary: 'text-primary-foreground',
  secondary: 'text-foreground',
  outline: 'text-foreground',
  ghost: 'text-foreground',
  danger: 'text-destructive-solid-foreground',
  inverse: 'text-primary',
  link: 'text-primary',
};

const iconColors: Record<ButtonVariant, string> = {
  primary: colors.primaryForeground,
  secondary: colors.foreground,
  outline: colors.foreground,
  ghost: colors.foreground,
  danger: colors.destructiveSolidForeground,
  inverse: colors.primary,
  link: colors.primary,
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-10 rounded-sm px-4 gap-2',
  md: 'h-12 rounded-md px-5 gap-2.5',
  lg: 'h-[54px] rounded-lg px-6 gap-3',
};

const labelSizeClasses: Record<ButtonSize, string> = {
  sm: 'text-[14px]',
  md: 'text-[15px]',
  lg: 'text-[17px]',
};

const iconSizes: Record<ButtonSize, number> = { sm: 18, md: 20, lg: 22 };

export function Button({
  label,
  variant = 'primary',
  size = 'lg',
  icon,
  leading,
  pending = false,
  disabled,
  className,
  labelClassName,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || pending;
  const isLink = variant === 'link';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: pending }}
      disabled={isDisabled}
      className={cn(
        'flex-row items-center justify-center',
        isLink ? 'self-center py-2' : sizeClasses[size],
        containerClasses[variant],
        isDisabled && !isLink && 'opacity-50',
        className,
      )}
      {...props}>
      {pending ? (
        <Spinner color={iconColors[variant]} size="sm" />
      ) : (
        (leading ??
        (icon ? <AppIcon color={iconColors[variant]} name={icon} size={iconSizes[size]} /> : null))
      )}
      <Text
        className={cn(
          'font-sans-bold',
          labelSizeClasses[size],
          labelClasses[variant],
          isDisabled && isLink && 'text-muted-foreground-3',
          labelClassName,
        )}
        numberOfLines={1}>
        {label}
      </Text>
      {/* Mantém o rótulo centralizado quando há conteúdo à esquerda. */}
      {!pending && (leading || icon) ? <View className="w-0" /> : null}
    </Pressable>
  );
}
