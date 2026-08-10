import { ActivityIndicator, Pressable, type PressableProps, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors, shadows } from '@/shared/design/theme';
import { classNames } from '@/shared/lib/class-names';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'inverse';
type ButtonSize = 'md' | 'lg';

type ButtonProps = Omit<PressableProps, 'children'> & {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: AppIconName;
  pending?: boolean;
  className?: string;
};

const containerClasses: Record<ButtonVariant, string> = {
  primary: 'border-brand bg-brand',
  secondary: 'border-[1.5px] border-ink bg-white',
  danger: 'border-[1.5px] border-danger-border bg-white',
  ghost: 'border-transparent bg-transparent',
  inverse: 'border-white bg-white',
};

const labelClasses: Record<ButtonVariant, string> = {
  primary: 'text-white',
  secondary: 'text-ink',
  danger: 'text-danger',
  ghost: 'text-brand-strong',
  inverse: 'text-brand',
};

const iconColors: Record<ButtonVariant, string> = {
  primary: colors.surface,
  secondary: colors.ink,
  danger: colors.danger,
  ghost: colors.brandStrong,
  inverse: colors.brand,
};

const sizeClasses: Record<ButtonSize, string> = {
  md: 'min-h-[50px] rounded-input px-4',
  lg: 'min-h-[56px] rounded-button px-5',
};

const sizeLabelClasses: Record<ButtonSize, string> = {
  md: 'text-[15px]',
  lg: 'text-[17px]',
};

export function Button({
  label,
  variant = 'primary',
  size = 'lg',
  icon,
  pending = false,
  disabled,
  className,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || pending;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: pending }}
      disabled={isDisabled}
      className={classNames(
        'flex-row items-center justify-center gap-2 border active:opacity-80',
        sizeClasses[size],
        containerClasses[variant],
        isDisabled && 'opacity-50',
        className,
      )}
      style={variant === 'primary' && !isDisabled ? { boxShadow: shadows.brand } : undefined}
      {...props}>
      {pending ? (
        <ActivityIndicator color={iconColors[variant]} />
      ) : (
        <View className="flex-row items-center gap-2.5">
          {icon && <AppIcon color={iconColors[variant]} name={icon} size={20} />}
          <Text
            className={classNames(
              'font-jakarta-bold',
              sizeLabelClasses[size],
              labelClasses[variant],
            )}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
