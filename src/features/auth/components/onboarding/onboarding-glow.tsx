import { useId } from 'react';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useCSSVariable } from 'uniwind';

type OnboardingGlowProps = {
  size: number;
  top: number;
  left: number;
};

export function OnboardingGlow({ size, top, left }: OnboardingGlowProps) {
  const id = useId();
  const color = useCSSVariable('--color-tint-teal') as string;

  return (
    <Svg
      height={size}
      pointerEvents="none"
      style={{ position: 'absolute', top, left }}
      width={size}>
      <Defs>
        <RadialGradient cx="50%" cy="50%" id={id} r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={1} />
          <Stop offset="0.7" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect fill={`url(#${id})`} height={size} width={size} />
    </Svg>
  );
}
