import {
  Button as PanelButton,
  type ButtonProps as PanelButtonProps,
} from 'panelui-native/components/button';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'inverse';
type ButtonSize = 'md' | 'lg';

type ButtonProps = Omit<PanelButtonProps, 'children' | 'variant'> & {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: AppIconName;
  pending?: boolean;
};

const panelVariant: Record<ButtonVariant, NonNullable<PanelButtonProps['variant']>> = {
  primary: 'primary',
  secondary: 'outline',
  danger: 'destructive',
  ghost: 'ghost',
  inverse: 'outline',
};

const variantClasses: Record<ButtonVariant, string> = {
  primary: '',
  secondary: 'border-[1.5px] border-foreground bg-card',
  danger: '',
  ghost: '',
  inverse: 'border-white bg-white',
};

const labelClasses: Record<ButtonVariant, string> = {
  primary: '',
  secondary: '',
  danger: '',
  ghost: 'text-accent-foreground',
  inverse: 'text-primary',
};

const iconColors: Partial<Record<ButtonVariant, string>> = {
  ghost: colors.accentForeground,
  inverse: colors.primary,
};

const disabledClasses: Record<ButtonVariant, string> = {
  primary: 'border-muted-foreground-3 bg-muted-foreground-3',
  secondary: 'border-border bg-muted',
  danger: 'border-muted-foreground-3 bg-muted-foreground-3',
  ghost: '',
  inverse: 'border-border-soft bg-border-soft',
};

const disabledLabelClasses: Record<ButtonVariant, string> = {
  primary: '',
  secondary: 'text-muted-foreground-3',
  danger: '',
  ghost: 'text-muted-foreground-3',
  inverse: 'text-muted-foreground-3',
};

export function Button({
  label,
  variant = 'primary',
  icon,
  pending = false,
  disabled,
  className,
  labelClassName,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || pending;

  return (
    <PanelButton
      accessibilityRole="button"
      disabled={disabled}
      loading={pending}
      startContent={
        icon ? <AppIcon color={iconColors[variant]} name={icon} size={20} /> : undefined
      }
      variant={panelVariant[variant]}
      className={cn(
        'shadow-none',
        variantClasses[variant],
        isDisabled && disabledClasses[variant],
        className,
      )}
      labelClassName={cn(
        'font-bold',
        labelClasses[variant],
        isDisabled && disabledLabelClasses[variant],
        labelClassName,
      )}
      {...props}>
      {label}
    </PanelButton>
  );
}
