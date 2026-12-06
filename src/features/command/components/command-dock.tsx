import type { PropsWithChildren } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardVisible } from '@/shared/hooks/use-keyboard-visible';

const DOCK_KEYBOARD_GAP = 8;
const DOCK_MIN_BOTTOM_PADDING = 12;

export function CommandDock({ children }: PropsWithChildren) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();

  return (
    <View
      className="gap-2.5 bg-background px-4 pt-2"
      style={{
        paddingBottom: keyboardVisible
          ? DOCK_KEYBOARD_GAP
          : Math.max(insets.bottom, DOCK_MIN_BOTTOM_PADDING),
      }}>
      {children}
    </View>
  );
}
