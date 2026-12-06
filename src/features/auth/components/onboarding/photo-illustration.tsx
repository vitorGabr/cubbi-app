import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { OnboardingItemCard } from '@/features/auth/components/onboarding/onboarding-item-card';
import {
  AnimatedView,
  Loop,
  Reveal,
} from '@/features/auth/components/onboarding/onboarding-motion';
import { useOnboardingArtScale } from '@/features/auth/hooks/use-onboarding-art-scale';
import type { OnboardingIllustrationProps } from '@/features/auth/types/onboarding.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';

const FLASH_HOLD = 450;
const FLASH_FADE = 500;
const FRAME_WIDTH = 280;
const FRAME_HEIGHT = 300;
const SUBJECT_SIZE = 132;
const CARD_ICON_SIZE = 34;

function ShutterFlash({ active }: OnboardingIllustrationProps) {
  const opacity = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(opacity);
    if (!active) {
      opacity.set(0);
      return;
    }
    opacity.set(1);
    opacity.set(withDelay(FLASH_HOLD, withTiming(0, { duration: FLASH_FADE })));
  }, [active, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <AnimatedView
      className="absolute inset-0 rounded-3xl bg-foreground"
      pointerEvents="none"
      style={animatedStyle}
    />
  );
}

function FrameCorners({ active }: OnboardingIllustrationProps) {
  return (
    <Loop active={active} className="absolute inset-5.5" duration={1800} kind="corner">
      <View className="absolute left-0 top-0 size-7.5 rounded-tl-xl border-l-3 border-t-3 border-primary" />
      <View className="absolute right-0 top-0 size-7.5 rounded-tr-xl border-r-3 border-t-3 border-primary" />
      <View className="absolute bottom-0 left-0 size-7.5 rounded-bl-xl border-b-3 border-l-3 border-primary" />
      <View className="absolute bottom-0 right-0 size-7.5 rounded-br-xl border-b-3 border-r-3 border-primary" />
    </Loop>
  );
}

export function PhotoIllustration({ active }: OnboardingIllustrationProps) {
  const { t } = useTranslation(['auth']);
  const scale = useOnboardingArtScale();

  return (
    <View className="flex-1 justify-center gap-8">
      <Reveal active={active} className="items-center" duration={600} fromScale={0.94}>
        <View
          className="items-center justify-center rounded-3xl border border-border bg-card"
          style={{ width: FRAME_WIDTH * scale, height: FRAME_HEIGHT * scale }}>
          <FrameCorners active={active} />
          <Icon3D name="fone-de-ouvido" size={SUBJECT_SIZE * scale} />
          <ShutterFlash active={active} />
          <Reveal
            active={active}
            bounce
            className="absolute -bottom-4.5"
            delay={700}
            fromScale={0.6}>
            <View className="h-9 flex-row items-center gap-1.5 rounded-full bg-primary pl-3 pr-4">
              <AppIcon colorClassName="accent-primary-foreground" name="check" size={16} />
              <Text className="font-sans-semibold text-sm text-primary-foreground">
                {t('auth:welcome.illustrations.saved')}
              </Text>
            </View>
          </Reveal>
        </View>
      </Reveal>
      <Reveal active={active} delay={900} offsetY={24}>
        <OnboardingItemCard
          art={<Icon3D name="fone-de-ouvido" size={CARD_ICON_SIZE} />}
          artClassName="size-12 bg-tint-blue"
          location={t('auth:welcome.illustrations.photoLocation')}
          title={t('auth:welcome.illustrations.photoItem')}
        />
      </Reveal>
    </View>
  );
}
