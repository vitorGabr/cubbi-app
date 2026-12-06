import { useWindowDimensions } from 'react-native';

import { onboardingArtScale } from '@/features/auth/services/onboarding-art-scale';

export function useOnboardingArtScale(): number {
  const { height } = useWindowDimensions();
  return onboardingArtScale(height);
}
