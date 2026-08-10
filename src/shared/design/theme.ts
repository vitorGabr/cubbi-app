/**
 * Espelho em JS dos tokens definidos em `src/global.css`.
 * Usado onde a estilização por className não alcança (ícones, tab bar,
 * placeholders de TextInput, ActivityIndicator).
 */
export const colors = {
  brand: '#12A594',
  brandStrong: '#0B7A6E',
  brandSoft: '#DCF2EE',
  brandBorder: '#8CD3C9',

  canvas: '#F7F9F8',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F4F3',

  ink: '#1E2523',
  inkSoft: '#3C4643',
  label: '#5A6663',
  muted: '#6B7572',
  subtle: '#9AA6A2',

  line: '#E3E8E6',
  lineSoft: '#EDF1EF',
  lineStrong: '#C2CBC7',

  danger: '#C4474A',
  dangerSoft: '#FBEDED',
  dangerBorder: '#F1C3C3',
} as const;

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const shadows = {
  brand: '0 8px 20px rgba(18, 165, 148, 0.35)',
  card: '0 4px 12px rgba(20, 30, 28, 0.06)',
  float: '0 6px 18px rgba(20, 30, 28, 0.10)',
} as const;
