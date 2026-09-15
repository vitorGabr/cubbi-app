import type { NativeStackNavigationOptions } from 'expo-router';

import { fonts } from '@/shared/design/theme';
import { useColors } from '@/shared/hooks/use-colors';
import { hasNativeHeader, supportsLiquidGlass } from '@/shared/lib/native-header';

type StackScreenOptionsConfig = {
  solidHeader?: boolean;
};

export function useStackScreenOptions({
  solidHeader = false,
}: StackScreenOptionsConfig = {}): NativeStackNavigationOptions {
  const colors = useColors();
  const contentStyle = { backgroundColor: colors.background };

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
    headerStyle: solidHeader ? { backgroundColor: colors.background } : undefined,
    headerLargeStyle: usesBlur ? { backgroundColor: 'transparent' } : undefined,
    headerShadowVisible: false,
    headerLargeTitleShadowVisible: false,
    headerBackButtonDisplayMode: 'minimal',
    headerTintColor: colors.primary,
    headerTitleStyle: { fontFamily: fonts.bold, color: colors.foreground },
    headerLargeTitleStyle: { fontFamily: fonts.extrabold, color: colors.foreground },
  };
}
