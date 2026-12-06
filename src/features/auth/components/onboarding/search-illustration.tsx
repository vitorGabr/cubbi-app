import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { BibiMascot } from '@/features/assistant/components/bibi-mascot';
import { OnboardingItemCard } from '@/features/auth/components/onboarding/onboarding-item-card';
import { Loop, Reveal } from '@/features/auth/components/onboarding/onboarding-motion';
import { useOnboardingArtScale } from '@/features/auth/hooks/use-onboarding-art-scale';
import { useTypedText } from '@/features/auth/hooks/use-typed-text';
import type { OnboardingIllustrationProps } from '@/features/auth/types/onboarding.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { cn } from '@/shared/lib/cn';

const CIRCLE_SIZE = 150;
const MASCOT_SIZE = 140;
const CARD_ICON_SIZE = 34;

type CrumbProps = {
  label: string;
  highlighted?: boolean;
};

function Crumb({ label, highlighted = false }: CrumbProps) {
  return (
    <View className={cn('rounded-sm px-2.5 py-1.5', highlighted ? 'bg-tint-blue' : 'bg-secondary')}>
      <Text
        className={cn(
          'text-sm',
          highlighted ? 'font-sans-semibold text-info-foreground' : 'font-sans text-foreground',
        )}>
        {label}
      </Text>
    </View>
  );
}

function CrumbSeparator() {
  return <Text className="font-sans text-sm text-muted-foreground">›</Text>;
}

export function SearchIllustration({ active }: OnboardingIllustrationProps) {
  const { t } = useTranslation(['auth']);
  const scale = useOnboardingArtScale();
  const { typed, done } = useTypedText(t('auth:welcome.illustrations.searchQuery'), active);
  const showResult = active && done;

  return (
    <View className="flex-1 justify-center gap-5">
      <Reveal active={active} className="items-end" duration={600} fromScale={0.9}>
        <View
          className="items-center justify-center rounded-full bg-accent"
          style={{ width: CIRCLE_SIZE * scale, height: CIRCLE_SIZE * scale }}>
          <BibiMascot pose={showResult ? 'achou' : 'procurando'} size={MASCOT_SIZE * scale} />
        </View>
      </Reveal>
      <Reveal active={active} delay={150} offsetY={20}>
        <View className="h-14 flex-row items-center gap-2.5 rounded-full border border-border bg-input px-4.5">
          <AppIcon colorClassName="accent-muted-foreground" name="search" size={20} />
          <Text className="font-sans text-base text-foreground">{typed}</Text>
          <Loop
            active={active}
            className="-ml-2 h-5 w-0.5 rounded-full bg-primary"
            duration={1000}
            kind="caret"
          />
        </View>
      </Reveal>
      <Reveal active={showResult} bounce duration={550} offsetY={20}>
        <OnboardingItemCard
          art={<Icon3D name="fone-de-ouvido" size={CARD_ICON_SIZE} />}
          artClassName="size-12 bg-tint-blue"
          title={t('auth:welcome.illustrations.resultTitle')}>
          <View className="flex-row flex-wrap items-center gap-1.5">
            <Crumb highlighted label={t('auth:welcome.illustrations.crumbRoom')} />
            <CrumbSeparator />
            <Crumb label={t('auth:welcome.illustrations.crumbFurniture')} />
            <CrumbSeparator />
            <Crumb label={t('auth:welcome.illustrations.crumbDrawer')} />
          </View>
        </OnboardingItemCard>
      </Reveal>
    </View>
  );
}
