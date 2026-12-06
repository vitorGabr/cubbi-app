import { GlassView } from 'expo-glass-effect';
import { TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { createContext, use, useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useCSSVariable, useUniwind } from 'uniwind';

import { useCapsuleSurface } from '@/features/command/hooks/use-capsule-surface';
import { APP_TABS, TAB_RAIL_METRICS, tabIndicatorOffset } from '@/features/command/services/tabs';
import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { haptics } from '@/shared/lib/haptics';

const { tabWidth, tabHeight, gap } = TAB_RAIL_METRICS;
const TAB_SIZE = { width: tabWidth, height: tabHeight } as const;
const INDICATOR_SPRING = { damping: 20, stiffness: 240, mass: 0.9 } as const;

const MoveIndicatorContext = createContext<(index: number) => void>(() => undefined);

export function TabRail() {
  const { t } = useTranslation('nodes');
  const hasNativeDockGlass = useCapsuleSurface() === 'glass';
  const reducedMotion = useReducedMotion();
  const offset = useSharedValue(0);
  const [placed, setPlaced] = useState(false);
  const currentIndex = useRef<number | null>(null);
  const { theme } = useUniwind();
  const dark = theme === 'dark';
  const lensTint = useCSSVariable('--color-command-lens') as string;
  const indicatorStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));

  const moveIndicator = useCallback(
    (index: number) => {
      if (index === currentIndex.current) return;
      const animate = currentIndex.current !== null && !reducedMotion;
      currentIndex.current = index;
      const target = tabIndicatorOffset(index, tabWidth, gap);
      offset.set(animate ? withSpring(target, INDICATOR_SPRING) : target);
      setPlaced(true);
    },
    [offset, reducedMotion],
  );

  return (
    <View
      accessibilityLabel={t('commandBar.tabs')}
      accessibilityRole="tablist"
      className="flex-row"
      style={{ columnGap: gap }}>
      {placed && !hasNativeDockGlass ? (
        <Animated.View
          className="absolute top-0.5 left-0 h-10 rounded-full bg-command-tab-selected"
          pointerEvents="none"
          style={[{ width: tabWidth }, indicatorStyle]}
        />
      ) : null}
      <MoveIndicatorContext value={moveIndicator}>
        {APP_TABS.map((tab, index) => (
          <TabTrigger asChild key={tab.name} name={tab.name}>
            <TabButton icon={tab.icon} index={index} label={t(tab.labelKey)} />
          </TabTrigger>
        ))}
      </MoveIndicatorContext>
      {placed && hasNativeDockGlass ? (
        // Draw above the icons so UIKit can refract them as the lens crosses the rail.
        <Animated.View
          className="absolute top-0.5 left-0 z-10 h-10"
          collapsable={false}
          pointerEvents="none"
          style={[{ width: tabWidth }, indicatorStyle]}>
          <GlassView
            colorScheme={dark ? 'dark' : 'light'}
            glassEffectStyle="clear"
            style={[StyleSheet.absoluteFill, { borderRadius: 20 }]}
            tintColor={lensTint}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

type TabButtonProps = Pick<TabTriggerSlotProps, 'isFocused' | 'onLongPress' | 'onPress'> & {
  icon: AppIconName;
  index: number;
  label: string;
};

function TabButton({
  icon,
  index,
  label,
  isFocused = false,
  onLongPress,
  onPress,
}: TabButtonProps) {
  const moveIndicator = use(MoveIndicatorContext);

  useLayoutEffect(() => {
    if (isFocused) moveIndicator(index);
  }, [index, isFocused, moveIndicator]);

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      className="items-center justify-center rounded-full"
      style={TAB_SIZE}
      onLongPress={onLongPress}
      onPress={(event) => {
        if (!isFocused) haptics.selection();
        onPress?.(event);
      }}>
      {icon === 'home' && isFocused ? (
        <SelectedHomeIcon />
      ) : (
        <AppIcon
          colorClassName={isFocused ? 'accent-foreground' : 'accent-command-inactive'}
          name={icon}
          size={24}
          strokeWidth={1.9}
        />
      )}
    </Pressable>
  );
}

function SelectedHomeIcon() {
  const fill = useCSSVariable('--color-foreground') as string;

  return (
    <Svg height={24} viewBox="0 0 24 24" width={24}>
      <Path
        d="M10.06 3.94a3 3 0 0 1 3.88 0l6.27 5.33A2.25 2.25 0 0 1 21 11v8a2 2 0 0 1-2 2h-4.1a.9.9 0 0 1-.9-.9v-2.85a2 2 0 0 0-4 0v2.85a.9.9 0 0 1-.9.9H5a2 2 0 0 1-2-2v-8c0-.67.29-1.29.79-1.73l6.27-5.33Z"
        fill={fill}
      />
    </Svg>
  );
}
