import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';

import { OnboardingHeader } from '@/features/auth/components/onboarding/onboarding-header';
import { OnboardingStepFrame } from '@/features/auth/components/onboarding/onboarding-step-frame';
import { ONBOARDING_STEPS } from '@/features/auth/components/onboarding/onboarding-steps';
import { useOnboardingFlow } from '@/features/auth/hooks/use-onboarding-flow';
import { markWelcomeAsSeen } from '@/features/auth/services/welcome-seen-storage';
import { track } from '@/shared/analytics/analytics';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';

function finish(): void {
  track('onboarding_completed');
  markWelcomeAsSeen();
  router.replace('/sign-in');
}

export default function WelcomeScreen() {
  const { t } = useTranslation(['auth', 'common']);
  const { step, isLast, advance, goBack } = useOnboardingFlow(ONBOARDING_STEPS.length);

  useEffect(() => {
    const current = ONBOARDING_STEPS[step];
    if (!current) return;
    track('onboarding_slide_viewed', { slide: current.key, index: step });
  }, [step]);

  function next(): void {
    if (isLast) {
      finish();
      return;
    }
    advance();
  }

  return (
    <Screen contentClassName="px-0" edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="auto" />
      <OnboardingHeader onBack={goBack} step={step} total={ONBOARDING_STEPS.length} />

      <View className="flex-1">
        {ONBOARDING_STEPS.map(({ key, Illustration }, index) => (
          <OnboardingStepFrame
            key={key}
            active={index === step}
            description={t(`auth:welcome.slides.${key}.description`)}
            direction={index < step ? -1 : 1}
            title={t(`auth:welcome.slides.${key}.title`)}>
            <Illustration active={index === step} />
          </OnboardingStepFrame>
        ))}
      </View>

      <View className="px-5 pb-4">
        <Button label={isLast ? t('auth:welcome.start') : t('common:next')} onPress={next} />
      </View>
    </Screen>
  );
}
