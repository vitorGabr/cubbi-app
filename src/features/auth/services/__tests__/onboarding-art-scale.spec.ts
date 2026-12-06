import { describe, expect, it } from 'bun:test';

import { onboardingArtScale } from '@/features/auth/services/onboarding-art-scale';

describe('onboardingArtScale', () => {
  it('keeps the full size on tall screens', () => {
    expect(onboardingArtScale(844)).toBe(1);
    expect(onboardingArtScale(932)).toBe(1);
  });

  it('shrinks the art on shorter screens', () => {
    expect(onboardingArtScale(768)).toBeCloseTo(0.8, 5);
  });

  it('never goes below the minimum scale', () => {
    expect(onboardingArtScale(667)).toBe(0.7);
    expect(onboardingArtScale(400)).toBe(0.7);
  });
});
