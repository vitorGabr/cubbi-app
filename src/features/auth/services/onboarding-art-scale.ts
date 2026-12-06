const CHROME_HEIGHT = 480;
const ART_HEIGHT = 360;
const MIN_SCALE = 0.7;

export function onboardingArtScale(windowHeight: number): number {
  const scale = (windowHeight - CHROME_HEIGHT) / ART_HEIGHT;
  return Math.min(1, Math.max(MIN_SCALE, scale));
}
