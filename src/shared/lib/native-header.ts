import { Platform } from 'react-native';

export const hasNativeHeader = Platform.OS === 'ios';

export const hasNativeContextMenu = Platform.OS === 'ios';

export const supportsLiquidGlass =
  Platform.OS === 'ios' && Number.parseInt(String(Platform.Version), 10) >= 26;
