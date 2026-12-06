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

import { APP_TABS, tabCapsuleOffset } from '@/features/command/services/tabs';
import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { haptics } from '@/shared/lib/haptics';

const TAB_WIDTH = 84;
const TAB_GAP = 30;
const CAPSULE_SPRING = { damping: 20, stiffness: 240, mass: 0.9 } as const;

const MoveCapsuleContext = createContext<(index: number) => void>(() => undefined);

export function TabRail() {
  const { t } = useTranslation('nodes');
  const reducedMotion = useReducedMotion();
  const offset = useSharedValue(0);
  const placed = useRef(false);
  const capsuleStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));

  function moveCapsule(index: number): void {
    const target = tabCapsuleOffset(index, TAB_WIDTH, TAB_GAP);
    const animate = placed.current && !reducedMotion;
    offset.set(animate ? withSpring(target, CAPSULE_SPRING) : target);
    placed.current = true;
  }

  return (
    <View
      accessibilityLabel={t('commandBar.tabs')}
      accessibilityRole="tablist"
      className="flex-row gap-7.5 self-center">
      <Animated.View
        className="absolute top-0 left-0 h-12 w-21 rounded-full bg-pill"
        pointerEvents="none"
        style={capsuleStyle}
      />
      <MoveCapsuleContext value={moveCapsule}>
        {APP_TABS.map((tab, index) => (
          <TabTrigger asChild key={tab.name} name={tab.name}>
            <TabButton icon={tab.icon} index={index} label={t(tab.labelKey)} />
          </TabTrigger>
        ))}
      </MoveCapsuleContext>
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
  const moveCapsule = use(MoveCapsuleContext);

  useEffect(() => {
    if (isFocused) moveCapsule(index);
  }, [index, isFocused, moveCapsule]);

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      className="h-12 w-21 items-center justify-center rounded-full"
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
