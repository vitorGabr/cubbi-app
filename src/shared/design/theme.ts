/**
 * Espelho em JS dos tokens definidos em `src/global.css`.
 * Usado onde a estilização por className não alcança (ícones, tab bar,
 * placeholders de TextInput, ActivityIndicator).
 */
export const colors = {
  background: '#F7F9F8',
  foreground: '#1E2523',
  foregroundMuted: '#3C4643',

  card: '#FFFFFF',
  cardForeground: '#1E2523',
  popover: '#FFFFFF',
  popoverForeground: '#1E2523',
  overlay: '#FFFFFF',
  inset: '#F1F4F3',

  primary: '#12A594',
  primaryForeground: '#FFFFFF',

  secondary: '#F1F4F3',
  secondaryForeground: '#1E2523',
  muted: '#F1F4F3',

  mutedForeground: '#5A6663',
  mutedForeground2: '#6B7572',
  mutedForeground3: '#9AA6A2',

  accent: '#DCF2EE',
  accentForeground: '#0B7A6E',
  accentBorder: '#8CD3C9',

  destructive: '#C4474A',
  destructiveForeground: '#A6383B',
  destructiveSolidForeground: '#FFFFFF',
  destructiveMuted: '#FBEDED',
  destructiveBorder: '#F1C3C3',

  warning: '#B8730A',
  warningForeground: '#8F5907',
  warningMuted: '#F6E7C9',

  success: '#12A594',
  successForeground: '#0B7A6E',

  info: '#2F6FD0',
  infoForeground: '#24559F',

  border: '#E3E8E6',
  borderSoft: '#EDF1EF',
  borderStrong: '#C2CBC7',
  input: '#E3E8E6',
  ring: '#12A594',

  surface: '#F7F9F8',
  surfaceSecondary: '#F1F4F3',
  surfaceTertiary: '#E8EDEB',
  skeleton: '#EDF1EF',
} as const;

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;
