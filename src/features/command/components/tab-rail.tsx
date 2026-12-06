import { TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { createContext, use, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { GlassCapsule } from '@/features/command/components/glass-capsule';
import { APP_TABS, tabIndicatorOffset } from '@/features/command/services/tabs';
import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { haptics } from '@/shared/lib/haptics';

const TAB_WIDTH = 76;
const TAB_GAP = 4;
const INDICATOR_SPRING = { damping: 20, stiffness: 240, mass: 0.9 } as const;

const MoveIndicatorContext = createContext<(index: number) => void>(() => undefined);

export function TabRail() {
  const { t } = useTranslation('nodes');
  const reducedMotion = useReducedMotion();
  const offset = useSharedValue(0);
  const placed = useRef(false);
  const indicatorStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));

  function moveIndicator(index: number): void {
    const target = tabIndicatorOffset(index, TAB_WIDTH, TAB_GAP);
    const animate = placed.current && !reducedMotion;
    offset.set(animate ? withSpring(target, INDICATOR_SPRING) : target);
    placed.current = true;
  }

  return (
    <GlassCapsule interactive className="p-1">
      <View
        accessibilityLabel={t('commandBar.tabs')}
        accessibilityRole="tablist"
        className="flex-row gap-1">
        <Animated.View
          className="absolute top-0 left-0 h-12 w-19 rounded-full bg-pill"
          pointerEvents="none"
          style={indicatorStyle}
        />
        <MoveIndicatorContext value={moveIndicator}>
          {APP_TABS.map((tab, index) => (
            <TabTrigger asChild key={tab.name} name={tab.name}>
              <TabButton icon={tab.icon} index={index} label={t(tab.labelKey)} />
            </TabTrigger>
          ))}
        </MoveIndicatorContext>
      </View>
    </GlassCapsule>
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

  useEffect(() => {
    if (isFocused) moveIndicator(index);
  }, [index, isFocused, moveIndicator]);

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      className="h-12 w-19 items-center justify-center rounded-full"
      onLongPress={onLongPress}
      onPress={(event) => {
        if (!isFocused) haptics.selection();
        onPress?.(event);
      }}>
      <AppIcon
        colorClassName={isFocused ? 'accent-pill-foreground' : 'accent-muted-foreground'}
        name={icon}
        size={24}
        strokeWidth={1.9}
      />
    </Pressable>
  );
}
