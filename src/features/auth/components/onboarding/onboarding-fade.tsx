import { LinearGradient } from 'expo-linear-gradient';
import { useCSSVariable } from 'uniwind';

type OnboardingFadeProps = {
  edge: 'top' | 'bottom';
  height: number;
};

export function OnboardingFade({ edge, height }: OnboardingFadeProps) {
  const background = useCSSVariable('--color-background') as string;
  const transparent = `${background}00`;

  return (
    <LinearGradient
      colors={edge === 'top' ? [background, transparent] : [transparent, background]}
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, right: 0, [edge]: 0, height }}
    />
  );
}
