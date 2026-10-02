import { useEffect } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Easing,
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AnimatedView } from '@/features/auth/components/onboarding/onboarding-motion';
import { IconButton } from '@/shared/components/ui/icon-button';

const FILL_DURATION = 600;

function ProgressSegment({ filled }: { filled: boolean }) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(filled ? 1 : 0);

  useEffect(() => {
    progress.set(
      withTiming(filled ? 1 : 0, {
        duration: reducedMotion ? 0 : FILL_DURATION,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [filled, progress, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));

  return (
    <View className="h-1 flex-1 overflow-hidden rounded-full bg-border">
      <AnimatedView className="h-full rounded-full bg-primary" style={animatedStyle} />
    </View>
  );
}

type OnboardingHeaderProps = {
  step: number;
  total: number;
  onBack: () => void;
};

function ProgressSegments({ step, total }: Pick<OnboardingHeaderProps, 'step' | 'total'>) {
  const { t } = useTranslation(['ui']);

  return (
    <AnimatedView
      accessibilityLabel={t('ui:stepProgress.label', { current: step + 1, total })}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 1, max: total, now: step + 1 }}
      className="flex-1 flex-row gap-1.5"
      layout={LinearTransition}>
      {Array.from({ length: total }, (_, index) => (
        <ProgressSegment key={index} filled={index <= step} />
      ))}
    </AnimatedView>
  );
}

export function OnboardingHeader({ step, total, onBack }: OnboardingHeaderProps) {
  const { t } = useTranslation(['common']);
  const isFirst = step === 0;

  return (
    <View className="h-10 flex-row items-center gap-3.5 px-5">
      {isFirst ? null : (
        <AnimatedView entering={FadeIn} exiting={FadeOut}>
          <IconButton
            accessibilityLabel={t('common:back')}
            icon="back"
            onPress={onBack}
            variant="floating"
          />
        </AnimatedView>
      )}
      <ProgressSegments step={step} total={total} />
    </View>
  );
}
