import { View } from 'react-native';

import { OnboardingCanvas } from '@/features/auth/components/onboarding/onboarding-canvas';
import { OnboardingFade } from '@/features/auth/components/onboarding/onboarding-fade';
import {
  Loop,
  type LoopKind,
  Reveal,
} from '@/features/auth/components/onboarding/onboarding-motion';
import { ONBOARDING_PHOTOS } from '@/features/auth/components/onboarding/onboarding-photos';
import type { OnboardingIllustrationProps } from '@/features/auth/types/onboarding.types';
import { AppImage } from '@/shared/components/ui/app-image';
import { GlyphTile, type GlyphName } from '@/shared/components/ui/glyph';

type Room = {
  photo: number;
  pillClassName: string;
};

type RoomColumn = {
  icon: GlyphName;
  drift: Extract<LoopKind, 'driftUp' | 'driftDown'>;
  driftDuration: number;
  driftDelay: number;
  revealDelay: number;
  rooms: [Room, Room];
};

const COLUMNS: RoomColumn[] = [
  {
    icon: 'cama',
    drift: 'driftUp',
    driftDuration: 9000,
    driftDelay: 0,
    revealDelay: 50,
    rooms: [
      {
        photo: ONBOARDING_PHOTOS.bedroom,
        pillClassName: 'h-55 w-26.5 overflow-hidden rounded-full bg-tint-blue',
      },
      {
        photo: ONBOARDING_PHOTOS.kitchen,
        pillClassName: 'h-55 w-26.5 overflow-hidden rounded-full bg-tint-peach',
      },
    ],
  },
  {
    icon: 'sofa',
    drift: 'driftDown',
    driftDuration: 9000,
    driftDelay: 0,
    revealDelay: 180,
    rooms: [
      {
        photo: ONBOARDING_PHOTOS.livingRoom,
        pillClassName: 'h-55 w-26.5 overflow-hidden rounded-full bg-tint-mint',
      },
      {
        photo: ONBOARDING_PHOTOS.garage,
        pillClassName: 'h-55 w-26.5 overflow-hidden rounded-full bg-tint-yellow',
      },
    ],
  },
  {
    icon: 'cabide',
    drift: 'driftUp',
    driftDuration: 10000,
    driftDelay: 1000,
    revealDelay: 310,
    rooms: [
      {
        photo: ONBOARDING_PHOTOS.closet,
        pillClassName: 'h-55 w-26.5 overflow-hidden rounded-full bg-tint-peach',
      },
      {
        photo: ONBOARDING_PHOTOS.office,
        pillClassName: 'h-55 w-26.5 overflow-hidden rounded-full bg-tint-blue',
      },
    ],
  },
];

export function RoomsIllustration({ active }: OnboardingIllustrationProps) {
  return (
    <OnboardingCanvas>
      <View className="absolute left-5.75 top-0 flex-row gap-3">
        {COLUMNS.map((column) => (
          <Reveal
            key={column.icon}
            active={active}
            delay={column.revealDelay}
            duration={700}
            offsetY={24}>
            <Loop
              active={active}
              className="gap-3"
              delay={column.driftDelay}
              duration={column.driftDuration}
              kind={column.drift}>
              {column.rooms.map((room) => (
                <View key={room.photo} className={room.pillClassName}>
                  <AppImage className="absolute inset-0" contentFit="cover" source={room.photo} />
                </View>
              ))}
              <View className="absolute left-7.25 top-49 size-12 items-center justify-center rounded-full border border-border bg-card">
                <GlyphTile name={column.icon} size={34} />
              </View>
            </Loop>
          </Reveal>
        ))}
      </View>
      <OnboardingFade edge="top" height={40} />
      <OnboardingFade edge="bottom" height={80} />
    </OnboardingCanvas>
  );
}
