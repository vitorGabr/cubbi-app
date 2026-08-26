import { Button as PanelButton, type ButtonProps as PanelButtonProps } from 'panelui-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'inverse';
type ButtonSize = 'md' | 'lg';

type ButtonProps = Omit<PanelButtonProps, 'children' | 'variant' | 'size' | 'style'> & {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: AppIconName;
  pending?: boolean;
  /**
   * Só a forma de objeto. A função `(state) => style` do Pressable não chega
   * inteira ao PanelUI, que empilha o `style` num array junto do estilo
   * animado — o `className` é o caminho normal aqui de qualquer forma.
   */
  style?: StyleProp<ViewStyle>;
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

const panelSize: Record<ButtonSize, NonNullable<PanelButtonProps['size']>> = {
  md: 'lg',
  lg: 'xl',
};

/**
 * O apagado do botão inativo vai por `style`, e não pela classe do PanelUI.
 *
 * A variante `disabled` dele existe e escreve `opacity-[0.64]`, mas nunca chega
 * à tela: todo clicável da lib nasce de `AnimatedPressable`, que sempre publica
 * `opacity: 1 + pressed * (pressOpacity - 1)` no estilo animado — constante 1
 * em repouso. O Pressable do Uniwind ordena `[estilo da className, style]`, e o
 * estilo animado viaja dentro do `style`, ou seja, depois. O `1` ganha do
 * `0.64` e o botão em `loading` fica com a mesma cara de um ativo.
 *
 * `style` do chamador entra por último na mesma lista, então é o único lugar
 * que ganha do estilo animado.
 */
const disabledStyle = { opacity: 0.5 };

export function Button({
  label,
  variant = 'primary',
  size = 'lg',
  icon,
  pending = false,
  disabled,
  className,
  labelClassName,
  style,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || pending;

  return (
    <PanelButton
      accessibilityRole="button"
      disabled={disabled}
      loading={pending}
      size={panelSize[size]}
      startContent={
        icon ? <AppIcon color={iconColors[variant]} name={icon} size={20} /> : undefined
      }
      style={isDisabled ? [style, disabledStyle] : style}
      variant={panelVariant[variant]}
      className={cn('shadow-none', variantClasses[variant], className)}
      labelClassName={cn('font-bold', labelClasses[variant], labelClassName)}
      {...props}>
      {label}
    </PanelButton>
  );
}
