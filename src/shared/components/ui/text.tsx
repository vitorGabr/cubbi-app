import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

import { cn } from '@/shared/lib/cn';

type TextVariant =
  | 'display'
  | 'title'
  | 'heading'
  | 'subheading'
  | 'body'
  | 'body-strong'
  | 'caption'
  | 'label'
  | 'overline';

type TextProps = NativeTextProps & {
  variant?: TextVariant;
};

// Escala tipográfica do design v2 (Plus Jakarta Sans). Cor padrão por variante; sobrescreva
// com `className` quando o contexto pedir (ex.: texto sobre fundo primário).
const variantClasses: Record<TextVariant, string> = {
  display: 'font-sans-extrabold text-[34px] leading-[38px] tracking-[-1.2px] text-brand',
  title: 'font-sans-extrabold text-[28px] leading-[32px] tracking-[-0.8px] text-foreground',
  heading: 'font-sans-extrabold text-[21px] leading-[26px] tracking-[-0.4px] text-foreground',
  subheading: 'font-sans-bold text-[17px] leading-[22px] text-foreground',
  body: 'font-sans text-[15px] leading-[22px] text-foreground',
  'body-strong': 'font-sans-bold text-[15px] leading-[20px] text-foreground',
  caption: 'font-sans text-[13px] leading-[18px] text-muted-foreground',
  label: 'font-sans-semibold text-[12px] leading-[16px] text-muted-foreground',
  overline:
    'font-sans-bold text-[13px] leading-[16px] tracking-[0.3px] text-muted-foreground uppercase',
};

export function Text({ variant = 'body', className, ...props }: TextProps) {
  return <NativeText className={cn(variantClasses[variant], className)} {...props} />;
}
