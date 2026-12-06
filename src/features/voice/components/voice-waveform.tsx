import type { SharedValue } from 'react-native-reanimated';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { View } from 'react-native';
import { withUniwind } from 'uniwind';

import { cn } from '@/shared/lib/cn';

const AnimatedView = withUniwind(Animated.View);

const BAR_HEIGHTS = [10, 18, 28, 40, 22, 34, 48, 30, 16, 26, 38, 20, 12] as const;
const ACTIVE_FROM = 3;
const ACTIVE_TO = 10;
const MIN_BAR_HEIGHT = 6;
const RESTING_SCALE = 0.35;

type VoiceWaveformProps = {
  level: SharedValue<number>;
  active: boolean;
};

export function VoiceWaveform({ level, active }: VoiceWaveformProps) {
  return (
    <View
      accessibilityElementsHidden
      className="h-12.5 flex-row items-center justify-center gap-1.5"
      importantForAccessibility="no-hide-descendants">
      {BAR_HEIGHTS.map((height, index) => (
        <WaveBar
          highlighted={active && index >= ACTIVE_FROM && index <= ACTIVE_TO}
          key={index}
          level={level}
          maxHeight={height}
        />
      ))}
    </View>
  );
}

type WaveBarProps = {
  level: SharedValue<number>;
  maxHeight: number;
  highlighted: boolean;
};

function WaveBar({ level, maxHeight, highlighted }: WaveBarProps) {
  const style = useAnimatedStyle(() => {
    const scale = RESTING_SCALE + (1 - RESTING_SCALE) * level.get();
    return { height: Math.max(MIN_BAR_HEIGHT, maxHeight * scale) };
  });

  return (
    <AnimatedView
      className={cn('w-1.25 rounded-full', highlighted ? 'bg-primary' : 'bg-placeholder-border')}
      style={style}
    />
  );
}
