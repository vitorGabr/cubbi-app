import { requireOptionalNativeModule } from 'expo';
import { BlurView } from 'expo-blur';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { PropsWithChildren } from 'react';
import { Platform, View } from 'react-native';
import { useUniwind, withUniwind } from 'uniwind';

import { capsuleSurfaceFor } from '@/features/command/services/capsule-surface';
import { cn } from '@/shared/lib/cn';

const StyledGlassView = withUniwind(GlassView);
const StyledBlurView = withUniwind(BlurView);

function hasNativeModule(name: string): boolean {
  return Platform.OS === 'ios' && requireOptionalNativeModule(name) !== null;
}

const surface = capsuleSurfaceFor({
  liquidGlass:
    hasNativeModule('ExpoGlassEffect') && isLiquidGlassAvailable() && isGlassEffectAPIAvailable(),
  blur: hasNativeModule('ExpoBlur'),
});

type GlassCapsuleProps = PropsWithChildren<{
  className?: string;
  compact?: boolean;
  interactive?: boolean;
}>;

export function GlassCapsule({
  className,
  compact = false,
  interactive = false,
  children,
}: GlassCapsuleProps) {
  return (
    <View
      className={cn(
        'rounded-3xl',
        compact ? 'shadow-command dark:shadow-none' : 'shadow-float dark:shadow-float-dark',
      )}>
      <CapsuleSurface className={className} compact={compact} interactive={interactive}>
        {children}
      </CapsuleSurface>
    </View>
  );
}

function CapsuleSurface({ className, compact, interactive, children }: GlassCapsuleProps) {
  const { theme } = useUniwind();
  const dark = theme === 'dark';
  const outline = compact ? 'border-command-outline' : 'border-border';

  if (surface === 'glass') {
    return (
      <StyledGlassView
        className={cn('rounded-3xl', className)}
        colorScheme={dark ? 'dark' : 'light'}
        glassEffectStyle="regular"
        isInteractive={interactive}>
        {children}
      </StyledGlassView>
    );
  }

  if (surface === 'blur') {
    return (
      <View className={cn('overflow-hidden rounded-3xl border', outline, className)}>
        <StyledBlurView
          className="absolute inset-0"
          intensity={80}
          tint={dark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}
        />
        {children}
      </View>
    );
  }

  return (
    <View
      className={cn(
        'rounded-3xl border',
        outline,
        compact ? 'bg-command-surface' : 'bg-card',
        className,
      )}>
      {children}
    </View>
  );
}
