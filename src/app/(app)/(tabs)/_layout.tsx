import { Tabs } from 'expo-router';

import { AppTabBar } from '@/features/command/components/app-tab-bar';
import { NativeAppTabs } from '@/features/command/components/native-app-tabs';
import { supportsLiquidGlass } from '@/shared/lib/native-header';

export default function TabsLayout() {
  if (supportsLiquidGlass) return <NativeAppTabs />;

  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <AppTabBar {...props} />}>
      <Tabs.Screen name="(home)" />
      <Tabs.Screen name="share" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
