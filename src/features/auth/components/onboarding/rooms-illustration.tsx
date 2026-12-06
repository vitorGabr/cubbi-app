import { useTranslation } from 'react-i18next';
import { Text, useWindowDimensions, View } from 'react-native';

import { Reveal } from '@/features/auth/components/onboarding/onboarding-motion';
import { useOnboardingArtScale } from '@/features/auth/hooks/use-onboarding-art-scale';
import type { OnboardingIllustrationProps } from '@/features/auth/types/onboarding.types';
import { RoomArt, type RoomArtName } from '@/shared/components/ui/room-art';

const ROOMS = [
  'quarto',
  'cozinha',
  'sala',
  'garagem',
  'escritorio',
  'closet',
] as const satisfies readonly RoomArtName[];

const MAX_CONTENT_WIDTH = 672;
const HORIZONTAL_PADDING = 48;
const COLUMN_GAP = 12;
const TILE_HEIGHT = 96;
const TILE_INSET = 22;
const REVEAL_STEP = 90;

export function RoomsIllustration({ active }: OnboardingIllustrationProps) {
  const { t } = useTranslation(['auth']);
  const { width } = useWindowDimensions();
  const scale = useOnboardingArtScale();
  const tileWidth = (Math.min(width, MAX_CONTENT_WIDTH) - HORIZONTAL_PADDING - COLUMN_GAP) / 2;
  const tileHeight = TILE_HEIGHT * scale;

  return (
    <View className="flex-1 flex-row flex-wrap content-center gap-x-3 gap-y-3.5">
      {ROOMS.map((room, index) => (
        <Reveal
          active={active}
          delay={index * REVEAL_STEP}
          fromScale={0.92}
          key={room}
          offsetY={16}>
          <View className="gap-1.5" style={{ width: tileWidth }}>
            <View
              className="items-center justify-center overflow-hidden rounded-xl border border-border bg-input"
              style={{ height: tileHeight }}>
              <RoomArt
                height={tileHeight - TILE_INSET}
                name={room}
                width={tileWidth - TILE_INSET}
              />
            </View>
            <Text className="font-sans-medium text-footnote text-foreground">
              {t(`auth:welcome.illustrations.rooms.${room}`)}
            </Text>
          </View>
        </Reveal>
      ))}
    </View>
  );
}
