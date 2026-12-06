import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { OnboardingCanvas } from '@/features/auth/components/onboarding/onboarding-canvas';
import { OnboardingGlow } from '@/features/auth/components/onboarding/onboarding-glow';
import { Loop, Reveal } from '@/features/auth/components/onboarding/onboarding-motion';
import { OnboardingSparkle } from '@/features/auth/components/onboarding/onboarding-sparkle';
import type { OnboardingIllustrationProps } from '@/features/auth/types/onboarding.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { GlyphTile, type GlyphName } from '@/shared/components/ui/glyph';

type Bubble = {
  icon: GlyphName;
  iconSize: number;
  positionClassName: string;
  bubbleClassName: string;
  revealDelay: number;
  floatDuration: number;
  floatDelay: number;
};

const BUBBLES: Bubble[] = [
  {
    icon: 'chave',
    iconSize: 52,
    positionClassName: 'absolute left-[36px] top-[44px]',
    bubbleClassName:
      'size-19 items-center justify-center rounded-full border border-border bg-card',
    revealDelay: 100,
    floatDuration: 5000,
    floatDelay: 0,
  },
  {
    icon: 'fone-de-ouvido',
    iconSize: 50,
    positionClassName: 'absolute left-[282px] top-[58px]',
    bubbleClassName:
      'size-18 items-center justify-center rounded-full border border-border bg-card',
    revealDelay: 200,
    floatDuration: 6000,
    floatDelay: 800,
  },
  {
    icon: 'livro',
    iconSize: 44,
    positionClassName: 'absolute left-[18px] top-[238px]',
    bubbleClassName:
      'size-16 items-center justify-center rounded-full border border-border bg-card',
    revealDelay: 300,
    floatDuration: 5500,
    floatDelay: 1200,
  },
  {
    icon: 'mala-de-viagem',
    iconSize: 48,
    positionClassName: 'absolute left-[298px] top-[250px]',
    bubbleClassName:
      'size-17.5 items-center justify-center rounded-full border border-border bg-card',
    revealDelay: 400,
    floatDuration: 6500,
    floatDelay: 400,
  },
  {
    icon: 'caixa-de-ferramentas',
    iconSize: 42,
    positionClassName: 'absolute left-[96px] top-[334px]',
    bubbleClassName:
      'size-15.5 items-center justify-center rounded-full border border-border bg-card',
    revealDelay: 500,
    floatDuration: 5000,
    floatDelay: 1600,
  },
  {
    icon: 'camera',
    iconSize: 46,
    positionClassName: 'absolute left-[232px] top-[338px]',
    bubbleClassName:
      'size-16.5 items-center justify-center rounded-full border border-border bg-card',
    revealDelay: 600,
    floatDuration: 6000,
    floatDelay: 2000,
  },
];

export function PlacesIllustration({ active }: OnboardingIllustrationProps) {
  const { t } = useTranslation(['auth']);

  return (
    <OnboardingCanvas>
      <OnboardingGlow left={15} size={360} top={35} />
      <View className="absolute left-11.25 top-16.25 size-75 rounded-full border border-border" />
      <View className="absolute left-23.75 top-28.75 size-50 rounded-full border border-border" />
      <Loop
        active={active}
        className="absolute left-1.25 top-6.25 size-95 rounded-full border-[1.5px] border-dashed border-border-strong"
        duration={60000}
        kind="spin"
      />

      {BUBBLES.map((bubble) => (
        <Reveal
          key={bubble.icon}
          active={active}
          bounce
          className={bubble.positionClassName}
          delay={bubble.revealDelay}
          fromScale={0.6}>
          <Loop
            active={active}
            className={bubble.bubbleClassName}
            delay={bubble.floatDelay}
            duration={bubble.floatDuration}
            kind="float">
            <GlyphTile name={bubble.icon} size={bubble.iconSize} />
          </Loop>
        </Reveal>
      ))}

      <OnboardingSparkle
        active={active}
        className="absolute left-37.5 top-7"
        duration={2400}
        size={22}
        tone="primary"
      />
      <OnboardingSparkle
        active={active}
        className="absolute left-82.5 top-45"
        delay={700}
        duration={3000}
        size={16}
        tone="warning"
      />
      <OnboardingSparkle
        active={active}
        className="absolute left-10.5 top-42.5"
        delay={1300}
        duration={2800}
        size={14}
        tone="primary"
      />

      <Reveal
        active={active}
        bounce
        className="absolute inset-x-0 top-47 items-center"
        delay={750}
        duration={700}
        fromScale={0.6}>
        <View className="h-13.5 flex-row items-center gap-2.5 rounded-full border border-border bg-card pl-2.5 pr-5">
          <View className="size-8.5 items-center justify-center rounded-full bg-primary">
            <AppIcon
              colorClassName="accent-primary-foreground"
              name="check"
              size={16}
              strokeWidth={3}
            />
          </View>
          <View>
            <Text className="font-sans-extrabold text-subhead text-foreground">
              {t('auth:welcome.illustrations.placeName')}
            </Text>
            <Text className="font-sans-semibold text-xs text-primary">
              {t('auth:welcome.illustrations.placeLocation')}
            </Text>
          </View>
        </View>
      </Reveal>
    </OnboardingCanvas>
  );
}
