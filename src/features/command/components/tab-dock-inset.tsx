import { createContext, use } from 'react';
import { View } from 'react-native';

export const TabDockInsetContext = createContext(0);

export function TabDockSpacer() {
  const height = use(TabDockInsetContext);

  return <View pointerEvents="none" style={{ height }} />;
}
