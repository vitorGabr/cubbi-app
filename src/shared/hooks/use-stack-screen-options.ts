import type { NativeStackNavigationOptions } from 'expo-router';
import { useCSSVariable, useUniwind } from 'uniwind';

import { fonts } from '@/shared/design/theme';
import {
  hasNativeHeader,
  screensControlStatusBar,
  supportsLiquidGlass,
} from '@/shared/lib/native-header';

type StackScreenOptionsConfig = {
  solidHeader?: boolean;
};

export const lightStatusBarOptions: NativeStackNavigationOptions = screensControlStatusBar
  ? { statusBarStyle: 'light' }
  : {};

export function useStackScreenOptions({
  solidHeader = false,
}: StackScreenOptionsConfig = {}): NativeStackNavigationOptions {
  const { theme } = useUniwind();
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
    headerTitleStyle: { fontFamily: fonts.bold },
    headerLargeTitleStyle: { fontFamily: fonts.extrabold, color: foregroundColor },
    statusBarStyle: theme === 'dark' ? 'light' : 'dark',
  };
}
