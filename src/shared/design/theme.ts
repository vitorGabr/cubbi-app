/**
 * Espelho em JS dos tokens definidos em `src/global.css`.
 * Usado onde a estilização por className não alcança (ícones, tab bar,
 * placeholders de TextInput, ActivityIndicator, gradientes).
 */
export const colors = {
  background: '#FFFFFF',
  foreground: '#111827',
  foregroundMuted: '#374151',

  card: '#FFFFFF',
  cardForeground: '#111827',
  popover: '#FFFFFF',
  popoverForeground: '#111827',
  overlay: '#FFFFFF',
  inset: '#F7F8F8',

  primary: '#0E8A6F',
  primaryForeground: '#FFFFFF',
  primaryStrong: '#0A6B57',
  primaryGradientFrom: '#12B08A',
  primaryGradientTo: '#0B7A66',
  brand: '#0F3D3A',

  secondary: '#F2F4F5',
  secondaryForeground: '#111827',
  muted: '#F7F8F8',

  mutedForeground: '#6B7280',
  mutedForeground2: '#8A929B',
  mutedForeground3: '#9AA1AA',

  accent: '#E3F3EE',
  accentForeground: '#0E8A6F',
  accentBorder: '#0E8A6F',

  destructive: '#E0704B',
  destructiveForeground: '#B8532F',
  destructiveSolidForeground: '#FFFFFF',
  destructiveMuted: '#FCEDE6',
  destructiveBorder: '#F3C9B7',

  warning: '#B8730A',
  warningForeground: '#8F5907',
  warningMuted: '#FBF3DF',

  success: '#0E8A6F',
  successForeground: '#0A6B57',

  info: '#4285F4',
  infoForeground: '#2B62C2',

  border: '#E3E8E6',
  borderSoft: '#EEF0F2',
  borderStrong: '#D5DBD9',
  input: '#F2F4F5',
  ring: '#0E8A6F',
  backdrop: 'rgba(17, 24, 39, 0.55)',

  surface: '#FFFFFF',
  surfaceSecondary: '#F7F8F8',
  surfaceTertiary: '#F2F4F5',
  skeleton: '#EEF0F2',
} as const;

/** Pastéis dos cards de ambiente, na mesma chave usada pelo catálogo de ícones 3D. */
export const tints = {
  blue: '#E6F1FC',
  peach: '#FCEDE6',
  mint: '#E3F3EE',
  yellow: '#FBF3DF',
  teal: '#DDF3EA',
  slate: '#EEF0F2',
  sand: '#F6EEDF',
  orange: '#FDE8DA',
  sky: '#E4F2F9',
  rose: '#FCE8EC',
} as const;

export type TintName = keyof typeof tints;

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;
