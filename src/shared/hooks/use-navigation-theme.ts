import { DarkTheme, DefaultTheme } from 'expo-router';
import { useCSSVariable, useUniwind } from 'uniwind';

type NavigationTheme = typeof DefaultTheme;

export function useNavigationTheme(): NavigationTheme {
  const { theme } = useUniwind();
  const [primaryColor, backgroundColor, cardColor, foregroundColor, borderColor, destructiveColor] =
    useCSSVariable([
      '--color-primary',
      '--color-background',
      '--color-card',
      '--color-foreground',
      '--color-border',
      '--color-destructive',
    ]) as string[];
  const base = theme === 'dark' ? DarkTheme : DefaultTheme;

  return {
    ...base,
    colors: {
      ...base.colors,
      primary: primaryColor,
      background: backgroundColor,
      card: cardColor,
      text: foregroundColor,
      border: borderColor,
      notification: destructiveColor,
    },
  };
}
