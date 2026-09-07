import { Switch as NativeSwitch, type SwitchProps as NativeSwitchProps } from 'react-native';

import { colors } from '@/shared/design/theme';

type SwitchProps = Omit<NativeSwitchProps, 'trackColor' | 'thumbColor' | 'ios_backgroundColor'>;

export function Switch(props: SwitchProps) {
  return (
    <NativeSwitch
      accessibilityRole="switch"
      ios_backgroundColor={colors.borderStrong}
      thumbColor={colors.card}
      trackColor={{ false: colors.borderStrong, true: colors.primary }}
      {...props}
    />
  );
}
