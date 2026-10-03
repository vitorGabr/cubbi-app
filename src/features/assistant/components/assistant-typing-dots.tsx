import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

const AnimatedView = withUniwind(Animated.View);

const DOT_DELAYS = [0, 150, 300] as const;
const HALF_CYCLE_MS = 500;

export function AssistantTypingDots() {
  return (
    <View className="flex-row gap-1">
      {DOT_DELAYS.map((delay) => (
        <TypingDot delay={delay} key={delay} />
      ))}
    </View>
  );
}

function TypingDot({ delay }: { delay: number }) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      return;
    }
    progress.set(
      withDelay(
        delay,
        withRepeat(
          withTiming(1, { duration: HALF_CYCLE_MS, easing: Easing.inOut(Easing.ease) }),
          -1,
          true,
        ),
      ),
    );
    return () => cancelAnimation(progress);
  }, [delay, progress, reducedMotion]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.3 + 0.7 * progress.get(),
    transform: [{ translateY: -3 * progress.get() }],
  }));

  return <AnimatedView className="size-1.5 rounded-full bg-primary" style={style} />;
}
