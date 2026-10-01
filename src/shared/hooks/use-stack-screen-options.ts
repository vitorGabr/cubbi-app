import type { NativeStackNavigationOptions } from 'expo-router';
import { useCSSVariable } from 'uniwind';

import { fonts } from '@/shared/design/theme';
import { hasNativeHeader, supportsLiquidGlass } from '@/shared/lib/native-header';

type StackScreenOptionsConfig = {
  solidHeader?: boolean;
};

export function useStackScreenOptions({
  solidHeader = false,
}: StackScreenOptionsConfig = {}): NativeStackNavigationOptions {
  const [backgroundColor, primaryColor, foregroundColor] = useCSSVariable([
    '--color-background',
    '--color-primary',
    '--color-foreground',
  ]) as string[];
  const contentStyle = { backgroundColor };

  if (!hasNativeHeader) {
    return { headerShown: false, contentStyle };
  }

  const usesBlur = !solidHeader && !supportsLiquidGlass;

  return {
    contentStyle,
    title: '',
    headerShown: true,
    headerTransparent: !solidHeader,
    headerBlurEffect: usesBlur ? 'systemChromeMaterial' : undefined,
    headerStyle: solidHeader ? { backgroundColor } : undefined,
    headerLargeStyle: usesBlur ? { backgroundColor: 'transparent' } : undefined,
    headerShadowVisible: false,
    headerLargeTitleShadowVisible: false,
    headerBackButtonDisplayMode: 'minimal',
    headerTintColor: primaryColor,
    headerTitleStyle: { fontFamily: fonts.bold, color: foregroundColor },
    headerLargeTitleStyle: { fontFamily: fonts.extrabold, color: foregroundColor },
  };
}
