import { useEffect } from 'react';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { withUniwind } from 'uniwind';

import { cn } from '@/shared/lib/cn';

const AnimatedView = withUniwind(Animated.View);

export type SkeletonProps = {
  className?: string;
};

export function Skeleton({ className }: SkeletonProps) {
  const opacity = useSharedValue(1);

  useEffect(() => {
    // `set` em vez de atribuir `.value`: é a API que o React Compiler aceita.
    opacity.set(
      withRepeat(withTiming(0.45, { duration: 800, easing: Easing.inOut(Easing.ease) }), -1, true),
    );
  }, [opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return <AnimatedView className={cn('rounded-md bg-skeleton', className)} style={style} />;
}
