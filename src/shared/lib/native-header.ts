import { Platform } from 'react-native';
import type { Edge } from 'react-native-safe-area-context';

export const hasNativeHeader = Platform.OS === 'ios';

export const hasNativeContextMenu = Platform.OS === 'ios';

export const supportsLiquidGlass =
  Platform.OS === 'ios' && Number.parseInt(String(Platform.Version), 10) >= 26;

export const supportsNestedFormSheet = Platform.OS === 'ios';

export const formSheetEdges: Edge[] = supportsNestedFormSheet
  ? ['left', 'right', 'bottom']
  : ['top', 'left', 'right', 'bottom'];

export const screensControlStatusBar = Platform.OS === 'ios';
