import type { PropsWithChildren } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const MIN_BOTTOM_PADDING = 16;
const KEYBOARD_BOTTOM_PADDING = 8;

type CommandBarProps = PropsWithChildren<{
  keyboardVisible?: boolean;
}>;

export function CommandBar({ keyboardVisible = false, children }: CommandBarProps) {
  const insets = useSafeAreaInsets();
  const paddingBottom = keyboardVisible
    ? KEYBOARD_BOTTOM_PADDING
    : Math.max(insets.bottom, MIN_BOTTOM_PADDING);

  return (
    <View className="bg-background px-4 pt-2" style={{ paddingBottom }}>
      <View className="w-full max-w-2xl gap-2.5 self-center">{children}</View>
    </View>
  );
}
