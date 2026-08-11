/**
 * Espelho em JS dos tokens definidos em `src/global.css`.
 * Usado onde a estilização por className não alcança (ícones, tab bar,
 * placeholders de TextInput, ActivityIndicator, boxShadow inline).
 */
export const colors = {
  background: '#F7F9F8',
  foreground: '#1E2523',
  foregroundMuted: '#3C4643',

  card: '#FFFFFF',
  cardForeground: '#1E2523',
  popover: '#FFFFFF',
  popoverForeground: '#1E2523',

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
  destructiveForeground: '#FFFFFF',
  destructiveMuted: '#FBEDED',
  destructiveBorder: '#F1C3C3',

  border: '#E3E8E6',
  borderSoft: '#EDF1EF',
  borderStrong: '#C2CBC7',
  input: '#E3E8E6',
  ring: '#12A594',
} as const;

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

/**
 * O Android reserva, acima e abaixo do texto, um bloco extra vindo das métricas
 * recomendadas da fonte. Esse bloco é assimétrico (sobra mais em cima), então
 * centralizar verticalmente deixa o glifo visivelmente baixo — bem aparente na
 * Plus Jakarta Sans, que tem métricas generosas. Desligar devolve o centro real.
 * Não existe utilitário Tailwind para isso e o iOS ignora a propriedade.
 */
export const centeredTextStyle = { includeFontPadding: false } as const;

/**
 * Só existem em JS: `boxShadow` inline. Não há utilitário `shadow-*`
 * correspondente no tema porque o RN não renderiza box-shadow via className.
 */
export const shadows = {
  primary: '0 8px 20px rgba(18, 165, 148, 0.35)',
  card: '0 4px 12px rgba(20, 30, 28, 0.06)',
  float: '0 6px 18px rgba(20, 30, 28, 0.10)',
} as const;
