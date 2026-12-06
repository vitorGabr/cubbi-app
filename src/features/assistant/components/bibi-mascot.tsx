import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { PixelRatio, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { BibiPose } from '@/features/assistant/types/assistant.types';
import { pickAssetTier } from '@/shared/lib/asset-tier';

const TIERS = [192, 384, 768] as const;

type BibiTier = (typeof TIERS)[number];

const POSE_SOURCES: Record<BibiPose, Record<BibiTier, number>> = {
  oi: {
    192: require('@/assets/mascot/bibi/192/oi.webp'),
    384: require('@/assets/mascot/bibi/384/oi.webp'),
    768: require('@/assets/mascot/bibi/768/oi.webp'),
  },
  neutro: {
    192: require('@/assets/mascot/bibi/192/neutro.webp'),
    384: require('@/assets/mascot/bibi/384/neutro.webp'),
    768: require('@/assets/mascot/bibi/768/neutro.webp'),
  },
  piscando: {
    192: require('@/assets/mascot/bibi/192/piscando.webp'),
    384: require('@/assets/mascot/bibi/384/piscando.webp'),
    768: require('@/assets/mascot/bibi/768/piscando.webp'),
  },
  ouvindo: {
    192: require('@/assets/mascot/bibi/192/ouvindo.webp'),
    384: require('@/assets/mascot/bibi/384/ouvindo.webp'),
    768: require('@/assets/mascot/bibi/768/ouvindo.webp'),
  },
  procurando: {
    192: require('@/assets/mascot/bibi/192/procurando.webp'),
    384: require('@/assets/mascot/bibi/384/procurando.webp'),
    768: require('@/assets/mascot/bibi/768/procurando.webp'),
  },
  achou: {
    192: require('@/assets/mascot/bibi/192/achou.webp'),
    384: require('@/assets/mascot/bibi/384/achou.webp'),
    768: require('@/assets/mascot/bibi/768/achou.webp'),
  },
  alerta: {
    192: require('@/assets/mascot/bibi/192/alerta.webp'),
    384: require('@/assets/mascot/bibi/384/alerta.webp'),
    768: require('@/assets/mascot/bibi/768/alerta.webp'),
  },
};

const DENSITY = PixelRatio.get();

const POSES = Object.keys(POSE_SOURCES) as BibiPose[];

type Motion = 'bob' | 'lean' | 'wiggle' | 'jump' | 'rest';

const POSE_MOTION: Record<BibiPose, { motion: Motion; duration: number }> = {
  oi: { motion: 'bob', duration: 2_400 },
  neutro: { motion: 'rest', duration: 3_200 },
  piscando: { motion: 'rest', duration: 3_200 },
  ouvindo: { motion: 'lean', duration: 1_600 },
  procurando: { motion: 'wiggle', duration: 600 },
  achou: { motion: 'jump', duration: 900 },
  alerta: { motion: 'wiggle', duration: 800 },
};

const BLINK_INTERVAL_MS = 3_600;
const BLINK_DURATION_MS = 160;

type BibiMascotProps = {
  pose: BibiPose;
  size: number;
};

export function BibiMascot({ pose, size }: BibiMascotProps) {
  const reducedMotion = useReducedMotion();
  const blinking = useBlink(pose === 'neutro' && !reducedMotion);
  const visiblePose = blinking ? 'piscando' : pose;
  const { motion } = POSE_MOTION[pose];
  const tier = pickAssetTier(TIERS, size * DENSITY);
  const progress = useSharedValue(0);
  const pop = useSharedValue(1);

  useEffect(() => {
    cancelAnimation(progress);
    progress.set(0);
    if (reducedMotion) {
      return;
    }
    const { duration } = POSE_MOTION[pose];
    pop.set(withSequence(withTiming(0.85, { duration: 0 }), withSpring(1, { damping: 9 })));
    progress.set(
      withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), -1, false),
    );
  }, [pop, pose, progress, reducedMotion]);

  const bodyStyle = useAnimatedStyle(() => {
    const t = progress.get();
    const wave = interpolate(t, [0, 0.5, 1], [0, 1, 0]);
    const swing = interpolate(t, [0, 0.25, 0.75, 1], [0, 1, -1, 0]);

    if (motion === 'jump') {
      return {
        transform: [
          { scale: pop.get() },
          { translateY: interpolate(t, [0, 0.2, 0.5, 0.8, 1], [0, 0, -0.18, 0, 0]) * size },
          { scaleX: interpolate(t, [0, 0.2, 0.5, 0.8, 1], [1.08, 0.94, 1, 1.04, 1.08]) },
          { scaleY: interpolate(t, [0, 0.2, 0.5, 0.8, 1], [0.92, 1.08, 1, 0.96, 0.92]) },
        ],
      };
    }
    if (motion === 'lean') {
      return {
        transform: [
          { scale: pop.get() },
          { translateY: -0.02 * size * wave },
          { rotate: `${-7 + 3 * wave}deg` },
        ],
      };
    }
    if (motion === 'wiggle') {
      return {
        transform: [
          { scale: pop.get() },
          { translateY: -0.02 * size * Math.abs(swing) },
          { rotate: `${3 * swing}deg` },
        ],
      };
    }
    const lift = motion === 'bob' ? 0.04 : 0.02;
    return {
      transform: [
        { scale: pop.get() },
        { translateY: -lift * size * wave },
        { scaleX: 1 - 0.02 * wave },
        { scaleY: 1 + 0.02 * wave },
      ],
    };
  });

  return (
    <Animated.View style={[{ width: size, height: size }, styles.body, bodyStyle]}>
      {POSES.map((name) => (
        <View
          key={name}
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { opacity: name === visiblePose ? 1 : 0 }]}>
          <Image
            accessibilityIgnoresInvertColors
            contentFit="contain"
            source={POSE_SOURCES[name][tier]}
            style={StyleSheet.absoluteFill}
          />
        </View>
      ))}
    </Animated.View>
  );
}

function useBlink(enabled: boolean): boolean {
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let reopen: ReturnType<typeof setTimeout> | undefined;
    const interval = setInterval(() => {
      setBlinking(true);
      reopen = setTimeout(() => setBlinking(false), BLINK_DURATION_MS);
    }, BLINK_INTERVAL_MS);
    return () => {
      clearInterval(interval);
      clearTimeout(reopen);
    };
  }, [enabled]);

  return enabled && blinking;
}

const styles = StyleSheet.create({
  body: { transformOrigin: '50% 90%' },
});
