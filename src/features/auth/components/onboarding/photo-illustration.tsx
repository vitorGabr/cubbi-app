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

import { OnboardingCanvas } from '@/features/auth/components/onboarding/onboarding-canvas';
import { OnboardingFade } from '@/features/auth/components/onboarding/onboarding-fade';
import { OnboardingGlow } from '@/features/auth/components/onboarding/onboarding-glow';
import {
  AnimatedView,
  Loop,
  Reveal,
} from '@/features/auth/components/onboarding/onboarding-motion';
import { ONBOARDING_PHOTOS } from '@/features/auth/components/onboarding/onboarding-photos';
import { OnboardingSparkle } from '@/features/auth/components/onboarding/onboarding-sparkle';
import type { OnboardingIllustrationProps } from '@/features/auth/types/onboarding.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { Card } from '@/shared/components/ui/card';
import { GlyphTile } from '@/shared/components/ui/glyph';

const FLASH_HOLD = 450;
const FLASH_FADE = 500;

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
      className="absolute inset-0 bg-white"
      pointerEvents="none"
      style={animatedStyle}
    />
  );
}

export function PhotoIllustration({ active }: OnboardingIllustrationProps) {
  const { t } = useTranslation(['auth']);

  return (
    <OnboardingCanvas>
      <OnboardingGlow left={15} size={360} top={35} />

      <Reveal
        active={active}
        className="absolute left-16.25 top-5.5 h-110 w-65 rounded-3xl border-[1.5px] border-border-strong bg-inset p-3"
        delay={50}
        duration={700}
        offsetY={24}>
        <View className="h-75 overflow-hidden rounded-2xl bg-accent">
          <AppImage
            className="absolute inset-0"
            contentFit="cover"
            source={ONBOARDING_PHOTOS.drawer}
          />
          <Loop active={active} className="absolute inset-7" duration={2200} kind="corner">
            <View className="absolute left-0 top-0 size-6.5 rounded-tl-xl border-l-4 border-t-4 border-white" />
            <View className="absolute right-0 top-0 size-6.5 rounded-tr-xl border-r-4 border-t-4 border-white" />
            <View className="absolute bottom-0 left-0 size-6.5 rounded-bl-xl border-b-4 border-l-4 border-white" />
            <View className="absolute bottom-0 right-0 size-6.5 rounded-br-xl border-b-4 border-r-4 border-white" />
          </Loop>
          <ShutterFlash active={active} />
        </View>
        <View className="items-center pt-3.5">
          <View className="size-14.5 rounded-full border-4 border-primary p-1">
            <View className="flex-1 rounded-full bg-primary" />
          </View>
        </View>
      </Reveal>

      <Reveal
        active={active}
        bounce
        className="absolute inset-x-7 top-69"
        delay={700}
        duration={700}
        offsetY={60}>
        <Card className="flex-row items-center gap-3 px-3.5 py-3" variant="outlined">
          <GlyphTile name="fone-de-ouvido" size={48} />
          <View className="min-w-0 flex-1">
            <Text className="font-sans-extrabold text-subhead text-foreground" numberOfLines={1}>
              {t('auth:welcome.illustrations.photoItem')}
            </Text>
            <Text
              className="mt-0.5 font-sans-semibold text-footnote text-primary"
              numberOfLines={1}>
              {t('auth:welcome.illustrations.photoLocation')}
            </Text>
          </View>
          <View className="h-7.5 flex-row items-center gap-1.5 rounded-full bg-accent px-2.5">
            <AppIcon
              colorClassName="accent-accent-foreground"
              name="check"
              size={12}
              strokeWidth={3}
            />
            <Text className="font-sans-bold text-xs text-accent-foreground">
              {t('auth:welcome.illustrations.saved')}
            </Text>
          </View>
        </Card>
      </Reveal>

      <OnboardingSparkle
        active={active}
        className="absolute left-7.5 top-15"
        duration={2600}
        size={20}
        tone="warning"
      />
      <OnboardingSparkle
        active={active}
        className="absolute left-85 top-37.5"
        delay={1000}
        duration={3000}
        size={16}
        tone="primary"
      />
      <OnboardingFade edge="bottom" height={60} />
    </OnboardingCanvas>
  );
}
