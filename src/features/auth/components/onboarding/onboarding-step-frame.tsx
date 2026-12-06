import { type PropsWithChildren, useEffect } from 'react';
import { Text, View } from 'react-native';
import {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AnimatedView, Reveal } from '@/features/auth/components/onboarding/onboarding-motion';

const FADE_DURATION = 450;
const SLIDE_DURATION = 600;
const SLIDE_DISTANCE = 40;

type OnboardingStepFrameProps = PropsWithChildren<{
  active: boolean;
  direction: -1 | 1;
  title: string;
  description: string;
}>;

export function OnboardingStepFrame({
  active,
  direction,
  title,
  description,
  children,
}: OnboardingStepFrameProps) {
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(active ? 1 : 0);
  const offset = useSharedValue(active ? 0 : direction * SLIDE_DISTANCE);

  useEffect(() => {
    opacity.set(withTiming(active ? 1 : 0, { duration: reducedMotion ? 0 : FADE_DURATION }));
    offset.set(
      withTiming(active ? 0 : direction * SLIDE_DISTANCE, {
        duration: reducedMotion ? 0 : SLIDE_DURATION,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [active, direction, offset, opacity, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateX: offset.get() }],
  }));

  return (
    <AnimatedView
      accessibilityElementsHidden={!active}
      className="absolute inset-0"
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
      pointerEvents={active ? 'auto' : 'none'}
      style={animatedStyle}>
      <View className="flex-1 px-6 pt-2">{children}</View>
      <Reveal active={active} className="gap-3 px-6 pb-6 pt-7" delay={150} offsetY={24}>
        <Text
          accessibilityRole="header"
          className="font-sans-bold text-6xl leading-10 tracking-tighter text-foreground">
          {title}
        </Text>
        <Text className="font-sans text-base leading-6 text-muted-foreground">{description}</Text>
      </Reveal>
    </AnimatedView>
  );
}
