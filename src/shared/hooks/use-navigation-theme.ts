import { DarkTheme, DefaultTheme } from 'expo-router';
import { useUniwind } from 'uniwind';

import { useColors } from '@/shared/hooks/use-colors';

type NavigationTheme = typeof DefaultTheme;

/**
 * Tema do React Navigation alinhado ao tema ativo do app. O header nativo do iOS usa `dark` para
 * forçar o estilo claro/escuro da navigation bar: sem isto ele fica sempre claro, e botões e busca
 * aparecem brancos no modo escuro.
 */
export function useNavigationTheme(): NavigationTheme {
  const { theme } = useUniwind();
  const colors = useColors();
  const base = theme === 'dark' ? DarkTheme : DefaultTheme;

  return {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}
