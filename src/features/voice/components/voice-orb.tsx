import type { SharedValue } from 'react-native-reanimated';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { View } from 'react-native';
import { withUniwind } from 'uniwind';

import { BibiMascot, type BibiPose } from '@/shared/components/ui/art';

const AnimatedView = withUniwind(Animated.View);

const RING_GROWTH = 0.08;

type VoiceOrbProps = {
  level: SharedValue<number>;
  pose: BibiPose;
};

export function VoiceOrb({ level, pose }: VoiceOrbProps) {
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + RING_GROWTH * level.get() }],
  }));

  return (
    <View className="size-65 items-center justify-center">
      <AnimatedView
        className="absolute inset-0 rounded-full border border-primary/25"
        style={ringStyle}
      />
      <View className="size-55 items-center justify-center rounded-full bg-accent">
        <BibiMascot pose={pose} size={200} />
      </View>
    </View>
  );
}
