import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useEffect } from 'react';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

import { cn } from '@/shared/lib/cn';

const AnimatedView = withUniwind(Animated.View);

type ProgressBarProps = {
  value?: number;

  variant?: 'primary' | 'inverse';
  className?: string;
};

export function ProgressBar({ value, variant = 'primary', className }: ProgressBarProps) {
  const { t } = useTranslation('ui');
  const indeterminate = value === undefined;
  const percent = Math.round(Math.min(1, Math.max(0, value ?? 0)) * 100);
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.set(1);
    if (indeterminate && !reducedMotion) {
      opacity.set(
        withRepeat(
          withTiming(0.35, { duration: 850, easing: Easing.inOut(Easing.ease) }),
          -1,
          true,
        ),
      );
    }
    return () => cancelAnimation(opacity);
  }, [indeterminate, opacity, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={indeterminate ? t('progressBar.loading') : undefined}
      accessibilityValue={indeterminate ? undefined : { min: 0, max: 100, now: percent }}
      accessibilityState={{ busy: indeterminate }}
      className={cn(
        'h-1.5 overflow-hidden rounded-full',
        variant === 'inverse' ? 'bg-white/30' : 'bg-border',
        className,
      )}>
      <AnimatedView
        className={cn('h-full rounded-full', variant === 'inverse' ? 'bg-white' : 'bg-primary')}
        style={[{ width: indeterminate ? '58%' : `${percent}%` }, animatedStyle]}
      />
    </View>
  );
}
