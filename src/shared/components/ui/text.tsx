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

const variantClasses: Record<TextVariant, string> = {
  display: 'font-sans-extrabold text-[34px] leading-[38px] tracking-[-1.2px] text-brand',
  title: 'font-sans-extrabold text-4xl leading-[32px] tracking-tighter text-foreground',
  heading: 'font-sans-extrabold text-[21px] leading-6.5 tracking-[-0.4px] text-foreground',
  subheading: 'font-sans-bold text-body leading-5.5 text-foreground',
  body: 'font-sans text-subhead leading-5.5 text-foreground',
  'body-strong': 'font-sans-bold text-subhead leading-[20px] text-foreground',
  caption: 'font-sans text-footnote leading-[18px] text-muted-foreground',
  label: 'font-sans-semibold text-xs leading-[16px] text-muted-foreground',
  overline:
    'font-sans-bold text-footnote leading-[16px] tracking-wide text-muted-foreground uppercase',
};

export function Text({ variant = 'body', className, ...props }: TextProps) {
  return <NativeText className={cn(variantClasses[variant], className)} {...props} />;
}
