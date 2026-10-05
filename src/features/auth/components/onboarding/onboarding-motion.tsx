import { type PropsWithChildren, useEffect } from 'react';
import type { ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  type EasingFunction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

export const AnimatedView = withUniwind(Animated.View);

const RESET_DELAY = 600;

type RevealProps = PropsWithChildren<{
  active: boolean;
  delay?: number;
  duration?: number;
  offsetY?: number;
  fromScale?: number;
  bounce?: boolean;
  className?: string;
}>;

export function Reveal({
  active,
  delay = 0,
  duration = 600,
  offsetY = 0,
  fromScale = 1,
  bounce = false,
  className,
  children,
}: RevealProps) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(progress);
    if (!active) {
      progress.set(withDelay(RESET_DELAY, withTiming(0, { duration: 0 })));
      return;
    }
    if (reducedMotion) {
      progress.set(1);
      return;
    }
    const easing = bounce ? Easing.out(Easing.back(1.5)) : Easing.out(Easing.cubic);
    progress.set(withDelay(delay, withTiming(1, { duration, easing })));
  }, [active, bounce, delay, duration, progress, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, progress.get()),
    transform: [
      { translateY: (1 - progress.get()) * offsetY },
      { scale: fromScale + (1 - fromScale) * progress.get() },
    ],
  }));

  return (
    <AnimatedView className={className} style={animatedStyle}>
      {children}
    </AnimatedView>
  );
}

export type LoopKind =
  | 'float'
  | 'twinkle'
  | 'spin'
  | 'driftUp'
  | 'driftDown'
  | 'corner'
  | 'ripple'
  | 'bounce'
  | 'caret';

type LoopConfig = {
  reverse: boolean;
  easing: EasingFunction;
  style: (progress: number) => ViewStyle;
};

const DRIFT_DISTANCE = 70;

function floatStyle(progress: number): ViewStyle {
  'worklet';
  return { transform: [{ translateY: -10 * progress }, { rotate: `${3 * progress}deg` }] };
}

function twinkleStyle(progress: number): ViewStyle {
  'worklet';
  return { opacity: 0.4 + 0.6 * progress, transform: [{ scale: 0.6 + 0.4 * progress }] };
}

function spinStyle(progress: number): ViewStyle {
  'worklet';
  return { transform: [{ rotate: `${360 * progress}deg` }] };
}

function driftUpStyle(progress: number): ViewStyle {
  'worklet';
  return { transform: [{ translateY: -DRIFT_DISTANCE * progress }] };
}

function driftDownStyle(progress: number): ViewStyle {
  'worklet';
  return { transform: [{ translateY: -DRIFT_DISTANCE * (1 - progress) }] };
}

function cornerStyle(progress: number): ViewStyle {
  'worklet';
  return { transform: [{ scale: 1 - 0.08 * progress }] };
}

function rippleStyle(progress: number): ViewStyle {
  'worklet';
  return { opacity: 0.7 * (1 - progress), transform: [{ scale: 0.4 + 1.2 * progress }] };
}

function bounceStyle(progress: number): ViewStyle {
  'worklet';
  return { transform: [{ translateY: -8 * progress }] };
}

function caretStyle(progress: number): ViewStyle {
  'worklet';
  return { opacity: progress < 0.5 ? 1 : 0 };
}

const LOOPS: Record<LoopKind, LoopConfig> = {
  float: { reverse: true, easing: Easing.inOut(Easing.ease), style: floatStyle },
  twinkle: { reverse: true, easing: Easing.inOut(Easing.ease), style: twinkleStyle },
  spin: { reverse: false, easing: Easing.linear, style: spinStyle },
  driftUp: { reverse: true, easing: Easing.inOut(Easing.ease), style: driftUpStyle },
  driftDown: { reverse: true, easing: Easing.inOut(Easing.ease), style: driftDownStyle },
  corner: { reverse: true, easing: Easing.inOut(Easing.ease), style: cornerStyle },
  ripple: { reverse: false, easing: Easing.out(Easing.ease), style: rippleStyle },
  bounce: { reverse: true, easing: Easing.inOut(Easing.ease), style: bounceStyle },
  caret: { reverse: false, easing: Easing.linear, style: caretStyle },
};

type LoopProps = PropsWithChildren<{
  kind: LoopKind;
  duration: number;
  active?: boolean;
  delay?: number;
  className?: string;
}>;

export function Loop({ kind, duration, active = true, delay = 0, className, children }: LoopProps) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const { reverse, easing, style } = LOOPS[kind];

  useEffect(() => {
    cancelAnimation(progress);
    if (!active || reducedMotion) {
      progress.set(0);
      return;
    }
    progress.set(withDelay(delay, withRepeat(withTiming(1, { duration, easing }), -1, reverse)));
    return () => cancelAnimation(progress);
  }, [active, delay, duration, easing, progress, reducedMotion, reverse]);

  const animatedStyle = useAnimatedStyle(() => style(progress.get()));

  return (
    <AnimatedView className={className} style={animatedStyle}>
      {children}
    </AnimatedView>
  );
}
