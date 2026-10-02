import type { ComponentType } from 'react';

import { PhotoIllustration } from '@/features/auth/components/onboarding/photo-illustration';
import { PlacesIllustration } from '@/features/auth/components/onboarding/places-illustration';
import { RoomsIllustration } from '@/features/auth/components/onboarding/rooms-illustration';
import { SearchIllustration } from '@/features/auth/components/onboarding/search-illustration';
import type { OnboardingIllustrationProps } from '@/features/auth/types/onboarding.types';

export type OnboardingStepKey = 'places' | 'photo' | 'rooms' | 'search';

export type OnboardingStep = {
  key: OnboardingStepKey;
  Illustration: ComponentType<OnboardingIllustrationProps>;
};

export const ONBOARDING_STEPS: OnboardingStep[] = [
  { key: 'places', Illustration: PlacesIllustration },
  { key: 'photo', Illustration: PhotoIllustration },
  { key: 'rooms', Illustration: RoomsIllustration },
  { key: 'search', Illustration: SearchIllustration },
];
