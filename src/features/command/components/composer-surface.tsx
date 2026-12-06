import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { PropsWithChildren } from 'react';
import { Platform, View } from 'react-native';
import { useUniwind, withUniwind } from 'uniwind';

import { composerSurfaceFor } from '@/features/command/services/composer-surface';

const StyledGlassView = withUniwind(GlassView);
const StyledBlurView = withUniwind(BlurView);

const surfaceKind = composerSurfaceFor(isLiquidGlassAvailable(), Platform.OS);

export function ComposerSurface({ children }: PropsWithChildren) {
  const { theme } = useUniwind();
  const dark = theme === 'dark';

  if (surfaceKind === 'glass') {
    return (
      <StyledGlassView
        isInteractive
        className="min-h-14 flex-row items-end gap-0.5 rounded-3xl px-1.5 py-1.25"
        colorScheme={dark ? 'dark' : 'light'}
        glassEffectStyle="regular">
        {children}
      </StyledGlassView>
    );
  }

  if (surfaceKind === 'blur') {
    return (
      <StyledBlurView
        className="min-h-14 flex-row items-end gap-0.5 overflow-hidden rounded-3xl border border-border-soft px-1.5 py-1.25"
        intensity={90}
        tint={dark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}>
        {children}
      </StyledBlurView>
    );
  }

  return (
    <View className="min-h-14 flex-row items-end gap-0.5 rounded-3xl border border-border bg-input px-1.5 py-1.25">
      {children}
    </View>
  );
}
