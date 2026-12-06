import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BibiMascot } from '@/features/assistant/components/bibi-mascot';
import { OnboardingItemCard } from '@/features/auth/components/onboarding/onboarding-item-card';
import { Loop, Reveal } from '@/features/auth/components/onboarding/onboarding-motion';
import { useOnboardingArtScale } from '@/features/auth/hooks/use-onboarding-art-scale';
import type { OnboardingIllustrationProps } from '@/features/auth/types/onboarding.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { RoomArt } from '@/shared/components/ui/room-art';

const CIRCLE_SIZE = 250;
const MASCOT_SIZE = 230;
const DRAWER_SIZE = 46;

export function PlacesIllustration({ active }: OnboardingIllustrationProps) {
  const { t } = useTranslation(['auth']);
  const scale = useOnboardingArtScale();

  return (
    <View className="flex-1 justify-center gap-6">
      <Reveal active={active} className="items-center" duration={700} fromScale={0.9}>
        <View
          className="items-center justify-center rounded-full bg-accent"
          style={{ width: CIRCLE_SIZE * scale, height: CIRCLE_SIZE * scale }}>
          <Loop active={active} duration={3200} kind="bounce">
            <BibiMascot pose="oi" size={MASCOT_SIZE * scale} />
          </Loop>
        </View>
      </Reveal>
      <Reveal active={active} delay={250} offsetY={24}>
        <OnboardingItemCard
          art={<RoomArt height={DRAWER_SIZE} name="gaveta" width={DRAWER_SIZE} />}
          artClassName="size-14 bg-secondary"
          location={t('auth:welcome.illustrations.placeLocation')}
          title={t('auth:welcome.illustrations.placeName')}
          trailing={<AppIcon colorClassName="accent-primary" name="location" size={20} />}
        />
      </Reveal>
    </View>
  );
}
