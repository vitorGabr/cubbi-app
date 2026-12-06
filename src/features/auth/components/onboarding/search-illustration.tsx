import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { OnboardingCanvas } from '@/features/auth/components/onboarding/onboarding-canvas';
import { OnboardingGlow } from '@/features/auth/components/onboarding/onboarding-glow';
import { Loop, Reveal } from '@/features/auth/components/onboarding/onboarding-motion';
import type { OnboardingIllustrationProps } from '@/features/auth/types/onboarding.types';
import { useTypedText } from '@/features/auth/hooks/use-typed-text';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Card } from '@/shared/components/ui/card';
import { GlyphTile } from '@/shared/components/ui/glyph';

function Crumb({ label }: { label: string }) {
  return (
    <Text className="rounded-sm bg-accent px-2 py-0.5 font-sans-bold text-xs text-accent-foreground">
      {label}
    </Text>
  );
}

export function SearchIllustration({ active }: OnboardingIllustrationProps) {
  const { t } = useTranslation(['auth']);
  const { typed, done } = useTypedText(t('auth:welcome.illustrations.searchQuery'), active);
  const showResults = active && done;

  return (
    <OnboardingCanvas>
      <OnboardingGlow left={15} size={360} top={60} />

      <Reveal
        active={active}
        className="absolute inset-x-6 top-6"
        delay={50}
        duration={600}
        offsetY={24}>
        <View className="h-14 flex-row items-center gap-2 rounded-2xl border-[1.5px] border-primary bg-card px-4">
          <AppIcon colorClassName="accent-primary" name="search" size={20} />
          <Text className="font-sans-semibold text-base text-foreground">{typed}</Text>
          <Loop
            active={active}
            className="h-5.5 w-0.5 rounded-full bg-primary"
            duration={1000}
            kind="caret"
          />
        </View>
      </Reveal>

      <Reveal
        active={showResults}
        bounce
        className="absolute inset-x-6 top-25"
        duration={550}
        offsetY={20}>
        <Card className="flex-row items-center gap-3 px-3.5 py-3" variant="outlined">
          <GlyphTile name="fone-de-ouvido" size={52} />
          <View className="min-w-0 flex-1 gap-1.5">
            <Text className="font-sans-extrabold text-subhead text-foreground" numberOfLines={1}>
              {t('auth:welcome.illustrations.resultTitle')}
            </Text>
            <View className="flex-row flex-wrap items-center gap-1">
              <Crumb label={t('auth:welcome.illustrations.crumbRoom')} />
              <Text className="text-xs text-muted-foreground-3">›</Text>
              <Crumb label={t('auth:welcome.illustrations.crumbFurniture')} />
              <Text className="text-xs text-muted-foreground-3">›</Text>
              <Crumb label={t('auth:welcome.illustrations.crumbDrawer')} />
            </View>
          </View>
        </Card>
      </Reveal>

      <Reveal
        active={showResults}
        bounce
        className="absolute inset-x-6 top-47.5"
        delay={120}
        duration={550}
        offsetY={20}>
        <View className="opacity-60">
          <Card className="flex-row items-center gap-3 px-3.5 py-2.5" variant="outlined">
            <GlyphTile name="mala-de-viagem" size={40} />
            <View className="flex-1">
              <Text className="font-sans-bold text-sm text-foreground" numberOfLines={1}>
                {t('auth:welcome.illustrations.secondaryTitle')}
              </Text>
              <Text className="mt-0.5 text-xs text-muted-foreground" numberOfLines={1}>
                {t('auth:welcome.illustrations.secondaryLocation')}
              </Text>
            </View>
          </Card>
        </View>
      </Reveal>

      <Reveal
        active={showResults}
        bounce
        className="absolute inset-x-0 top-65.5 items-center"
        delay={300}
        duration={600}
        fromScale={0.5}>
        <View className="size-37.5 items-center justify-center">
          <Loop
            active={showResults}
            className="absolute inset-5 rounded-full border-2 border-primary/40"
            duration={2000}
            kind="ripple"
          />
          <Loop
            active={showResults}
            className="absolute inset-5 rounded-full border-2 border-primary/40"
            delay={1000}
            duration={2000}
            kind="ripple"
          />
          <Loop active={showResults} duration={1600} kind="bounce">
            <GlyphTile name="localizacao" size={84} />
          </Loop>
        </View>
      </Reveal>
    </OnboardingCanvas>
  );
}
