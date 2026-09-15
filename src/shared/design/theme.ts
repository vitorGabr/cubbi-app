/**
 * Design tokens.
 *
 * Colors live in `global.css` (light and dark variants). This module only maps
 * the JS-side names to their CSS variables so that `useColors()` / `useTints()`
 * can resolve the value for the active theme at runtime.
 */

export const colorVariables = {
  background: '--color-background',
  foreground: '--color-foreground',
  foregroundMuted: '--color-foreground-muted',

  card: '--color-card',
  cardForeground: '--color-card-foreground',
  popover: '--color-popover',
  popoverForeground: '--color-popover-foreground',
  overlay: '--color-overlay',
  inset: '--color-inset',

  primary: '--color-primary',
  primaryForeground: '--color-primary-foreground',
  primaryStrong: '--color-primary-strong',
  primaryGradientFrom: '--color-primary-gradient-from',
  primaryGradientTo: '--color-primary-gradient-to',
  brand: '--color-brand',

  secondary: '--color-secondary',
  secondaryForeground: '--color-secondary-foreground',
  muted: '--color-muted',

  mutedForeground: '--color-muted-foreground',
  mutedForeground2: '--color-muted-foreground-2',
  mutedForeground3: '--color-muted-foreground-3',

  accent: '--color-accent',
  accentForeground: '--color-accent-foreground',
  accentBorder: '--color-accent-border',

  destructive: '--color-destructive',
  destructiveForeground: '--color-destructive-foreground',
  destructiveSolidForeground: '--color-destructive-solid-foreground',
  destructiveMuted: '--color-destructive-muted',
  destructiveBorder: '--color-destructive-border',

  warning: '--color-warning',
  warningForeground: '--color-warning-foreground',
  warningMuted: '--color-warning-muted',

  success: '--color-success',
  successForeground: '--color-success-foreground',

  info: '--color-info',
  infoForeground: '--color-info-foreground',

  border: '--color-border',
  borderSoft: '--color-border-soft',
  borderStrong: '--color-border-strong',
  input: '--color-input',
  ring: '--color-ring',
  backdrop: '--color-backdrop',

  surface: '--color-surface',
  surfaceSecondary: '--color-surface-secondary',
  surfaceTertiary: '--color-surface-tertiary',
  surfaceUsage: '--color-surface-usage',
  skeleton: '--color-skeleton',
} as const;

export type ColorName = keyof typeof colorVariables;

export const tintVariables = {
  blue: '--color-tint-blue',
  peach: '--color-tint-peach',
  mint: '--color-tint-mint',
  yellow: '--color-tint-yellow',
  teal: '--color-tint-teal',
  slate: '--color-tint-slate',
  sand: '--color-tint-sand',
  orange: '--color-tint-orange',
  sky: '--color-tint-sky',
  rose: '--color-tint-rose',
} as const;

export type TintName = keyof typeof tintVariables;

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;
