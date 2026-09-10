import { Switch as NativeSwitch, type SwitchProps as NativeSwitchProps } from 'react-native';

type SwitchProps = Omit<NativeSwitchProps, 'trackColor' | 'thumbColor' | 'ios_backgroundColor'>;

export function Switch(props: SwitchProps) {
  return (
    <NativeSwitch
      accessibilityRole="switch"
      ios_backgroundColorClassName="accent-border-strong"
      thumbColorClassName="accent-card"
      trackColorOffClassName="accent-border-strong"
      trackColorOnClassName="accent-primary"
      {...props}
    />
  );
}
