import { requireOptionalNativeModule } from 'expo';
import { isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

import { capsuleSurfaceFor } from '@/features/command/services/capsule-surface';

function hasNativeModule(name: string): boolean {
  return Platform.OS === 'ios' && requireOptionalNativeModule(name) !== null;
}

const nativeEffects = {
  liquidGlass:
    hasNativeModule('ExpoGlassEffect') && isLiquidGlassAvailable() && isGlassEffectAPIAvailable(),
  blur: hasNativeModule('ExpoBlur'),
};

export function useCapsuleSurface() {
  const [reduceTransparency, setReduceTransparency] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    let pending = true;
    const subscription = AccessibilityInfo.addEventListener(
      'reduceTransparencyChanged',
      (value) => {
        pending = false;
        setReduceTransparency(value);
      },
    );
    void AccessibilityInfo.isReduceTransparencyEnabled().then(
      (value) => {
        if (pending) setReduceTransparency(value);
      },
      () => undefined,
    );
    return () => {
      pending = false;
      subscription.remove();
    };
  }, []);

  return capsuleSurfaceFor({ ...nativeEffects, reduceTransparency });
}
