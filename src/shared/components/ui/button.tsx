import type { ReactNode } from 'react';
import { Pressable, type PressableProps, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Spinner } from '@/shared/components/ui/spinner';
import { cn } from '@/shared/lib/cn';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'contrast'
  | 'inverse'
  | 'link';
export type ButtonSize = 'sm' | 'md' | 'lg';

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;

  icon?: AppIconName;

  leading?: ReactNode;
  pending?: boolean;
  className?: string;
  labelClassName?: string;
};

const containerClasses: Record<ButtonVariant, string> = {
  primary: 'bg-primary active:bg-primary-strong',
  secondary: 'border border-border bg-input active:bg-secondary',
  outline: 'border border-border bg-transparent active:bg-secondary',
  ghost: 'bg-transparent active:bg-secondary',
  danger: 'bg-destructive active:opacity-90',
  contrast: 'bg-foreground active:opacity-90',
  inverse: 'bg-white active:opacity-90',
  link: 'bg-transparent',
};

const labelClasses: Record<ButtonVariant, string> = {
  primary: 'text-primary-foreground',
  secondary: 'text-foreground',
  outline: 'text-foreground',
  ghost: 'text-foreground',
  danger: 'text-destructive-solid-foreground',
  contrast: 'text-background',
  inverse: 'text-primary',
  link: 'text-primary',
};

const iconColorClasses: Record<ButtonVariant, string> = {
  primary: 'accent-primary-foreground',
  secondary: 'accent-foreground',
  outline: 'accent-foreground',
  ghost: 'accent-foreground',
  danger: 'accent-destructive-solid-foreground',
  contrast: 'accent-background',
  inverse: 'accent-primary',
  link: 'accent-primary',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-10 rounded-full px-4 gap-2',
  md: 'h-12 rounded-full px-5 gap-2.5',
  lg: 'h-14 rounded-full px-6 gap-2.5',
};

const labelSizeClasses: Record<ButtonSize, string> = {
  sm: 'text-sm',
  md: 'text-subhead',
  lg: 'text-base',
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
  const iconColorClassName = iconColorClasses[variant];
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
        <Spinner colorClassName={iconColorClassName} size="sm" />
      ) : (
        (leading ??
        (icon ? (
          <AppIcon colorClassName={iconColorClassName} name={icon} size={iconSizes[size]} />
        ) : null))
      )}
      <Text
        className={cn(
          'font-sans-semibold',
          labelSizeClasses[size],
          labelClasses[variant],
          isDisabled && isLink && 'text-muted-foreground-3',
          labelClassName,
        )}
        numberOfLines={1}>
        {label}
      </Text>

      {!pending && (leading || icon) ? <View className="w-0" /> : null}
    </Pressable>
  );
}
