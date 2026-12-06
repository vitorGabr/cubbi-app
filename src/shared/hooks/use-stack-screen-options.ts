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
  const [backgroundColor, foregroundColor] = useCSSVariable([
    '--color-background',
    '--color-foreground',
  ]) as string[];

  if (!hasNativeHeader) {
    return { headerShown: false };
  }

  const usesBlur = !solidHeader && !supportsLiquidGlass;

  return {
    title: '',
    headerShown: true,
    headerTransparent: !solidHeader,
    headerBlurEffect: usesBlur ? 'systemChromeMaterial' : undefined,
    headerStyle: solidHeader ? { backgroundColor } : undefined,
    headerLargeStyle: usesBlur ? { backgroundColor: 'transparent' } : undefined,
    headerShadowVisible: false,
    headerLargeTitleShadowVisible: false,
    headerBackButtonDisplayMode: 'minimal',
    headerTitleStyle: { fontFamily: fonts.semibold },
    headerLargeTitleStyle: { fontFamily: fonts.semibold, color: foregroundColor },
  };
}
