import { Switch as NativeSwitch, type SwitchProps as NativeSwitchProps, View } from 'react-native';

import { haptics } from '@/shared/lib/haptics';

type SwitchProps = Omit<NativeSwitchProps, 'trackColor' | 'thumbColor' | 'ios_backgroundColor'>;

export function Switch({ onValueChange, ...props }: SwitchProps) {
  return (
    <View className="shrink-0 self-center">
      <NativeSwitch
        accessibilityRole="switch"
        ios_backgroundColorClassName="accent-border-strong"
        thumbColorClassName="accent-card"
        trackColorOffClassName="accent-border-strong"
        trackColorOnClassName="accent-primary"
        onValueChange={(value) => {
          haptics.selection();
          return onValueChange?.(value);
        }}
        {...props}
      />
    </View>
  );
}
