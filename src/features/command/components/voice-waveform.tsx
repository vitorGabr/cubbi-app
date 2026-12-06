import { View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { cn } from '@/shared/lib/cn';

const BAR_HEIGHTS = [10, 18, 28, 40, 22, 34, 48, 30, 16, 26, 38, 20, 12] as const;
const ACTIVE_FROM = 3;
const ACTIVE_UNTIL = 10;
const RESTING_SCALE = 0.25;

type VoiceBarProps = {
  height: number;
  active: boolean;
  level: SharedValue<number>;
};

function VoiceBar({ height, active, level }: VoiceBarProps) {
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: RESTING_SCALE + (1 - RESTING_SCALE) * level.get() }],
  }));

  return (
    <Animated.View
      className={cn('w-1.25 rounded-full', active ? 'bg-primary' : 'bg-border-strong')}
      style={[{ height }, animatedStyle]}
    />
  );
}

export function VoiceWaveform({ level }: { level: SharedValue<number> }) {
  return (
    <View
      accessibilityElementsHidden
      className="h-12.5 flex-row items-center justify-center gap-1.5"
      importantForAccessibility="no-hide-descendants">
      {BAR_HEIGHTS.map((height, index) => (
        <VoiceBar
          active={index >= ACTIVE_FROM && index <= ACTIVE_UNTIL}
          height={height}
          key={`${index}-${height}`}
          level={level}
        />
      ))}
    </View>
  );
}
