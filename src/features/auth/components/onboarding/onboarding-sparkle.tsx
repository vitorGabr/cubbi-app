import Svg, { Path } from 'react-native-svg';
import { useCSSVariable } from 'uniwind';

import { Loop } from '@/features/auth/components/onboarding/onboarding-motion';

const SPARKLE_PATH = 'M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z';

type OnboardingSparkleProps = {
  active: boolean;
  tone: 'primary' | 'warning';
  size: number;
  duration: number;
  delay?: number;
  className: string;
};

export function OnboardingSparkle({
  active,
  tone,
  size,
  duration,
  delay,
  className,
}: OnboardingSparkleProps) {
  const color = useCSSVariable(
    tone === 'primary' ? '--color-primary' : '--color-warning',
  ) as string;

  return (
    <Loop active={active} className={className} delay={delay} duration={duration} kind="twinkle">
      <Svg height={size} viewBox="0 0 24 24" width={size}>
        <Path d={SPARKLE_PATH} fill={color} fillOpacity={0.45} />
      </Svg>
    </Loop>
  );
}
