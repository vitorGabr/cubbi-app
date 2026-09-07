import { Tabs } from 'expo-router';

import { TabBar } from '@/shared/components/ui/tab-bar';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, tabBarHideOnKeyboard: true }}
      tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Início' }} />
      <Tabs.Screen name="settings" options={{ title: 'Mais' }} />
    </Tabs>
  );
}
