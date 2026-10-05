import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { PropsWithChildren } from 'react';
import { View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import { cn } from '@/shared/lib/cn';

export const hasLiquidGlass = isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

type GlassVariant = 'field' | 'chip';

type GlassSurfaceProps = PropsWithChildren<{
  variant: GlassVariant;
  highlighted?: boolean;
}>;

const TINT_OPACITY_HEX = 'b3';

const contentClasses: Record<GlassVariant, string> = {
  field: 'gap-4 px-3 pb-3 pt-4',
  chip: 'h-9.5 justify-center px-3.5',
};

const glassRadius: Record<GlassVariant, number> = {
  field: 28,
  chip: 19,
};

const tintVariables: Record<GlassVariant, string> = {
  field: '--color-surface-usage',
  chip: '--color-accent',
};

const fallbackClasses: Record<GlassVariant, string> = {
  field: 'rounded-3xl border-[1.5px] border-border-soft bg-surface-usage',
  chip: 'rounded-full bg-accent',
};

export function GlassSurface({ variant, highlighted = false, children }: GlassSurfaceProps) {
  const tint = useCSSVariable(tintVariables[variant]) as string;

  if (hasLiquidGlass) {
    return (
      <GlassView
        isInteractive
        glassEffectStyle="regular"
        style={{ borderRadius: glassRadius[variant] }}
        tintColor={`${tint}${TINT_OPACITY_HEX}`}>
        <View className={contentClasses[variant]}>{children}</View>
      </GlassView>
    );
  }

  return (
    <View
      className={cn(
        contentClasses[variant],
        fallbackClasses[variant],
        highlighted && 'border-primary/25',
      )}>
      {children}
    </View>
  );
}
