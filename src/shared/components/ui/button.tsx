import { Button as PanelButton, type ButtonProps as PanelButtonProps } from 'panelui-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'inverse';
type ButtonSize = 'md' | 'lg';

type ButtonProps = Omit<PanelButtonProps, 'children' | 'variant' | 'size'> & {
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

const panelSize: Record<ButtonSize, NonNullable<PanelButtonProps['size']>> = {
  md: 'lg',
  lg: 'xl',
};

/**
 * O botão inativo é apagado por COR, não por opacidade.
 *
 * A variante `disabled` do PanelUI escreve `opacity-[0.64]` e ela nunca chega à
 * tela. Todo clicável da lib nasce de `AnimatedPressable`, que publica
 * `opacity: 1 + pressed * (pressOpacity - 1)` num estilo do Reanimated —
 * constante 1 em repouso, e escrito direto no nó nativo pela UI thread. A
 * opacidade é a única propriedade em disputa ali: quem escreve por último ganha,
 * e não é a folha de estilo. Um `style={{ opacity }}` nosso perde pelo mesmo
 * motivo — já foi tentado.
 *
 * Cor de fundo, de borda e de texto ninguém sobrescreve, então o estado inativo
 * é dito por elas. Vale para `pending` também: o spinner conta que algo está
 * acontecendo, a cor conta que não adianta tocar de novo.
 *
 * O cinza do `primary`/`danger` é médio de propósito — o spinner que o PanelUI
 * desenha nessas duas variantes é branco, e ele precisa continuar visível.
 */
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
  size = 'lg',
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
      size={panelSize[size]}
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
