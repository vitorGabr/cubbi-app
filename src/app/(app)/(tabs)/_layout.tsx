import { Tabs } from 'expo-router';

import { TabBar } from '@/shared/components/ui/tab-bar';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, tabBarHideOnKeyboard: true }}
      tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Início' }} />
      <Tabs.Screen name="settings" options={{ title: 'Mais' }} />
      {/* Ainda são rotas de aba por herança da v1; viram telas normais nos marcos M2 e M5. */}
      <Tabs.Screen name="places" options={{ href: null }} />
      <Tabs.Screen name="search" options={{ href: null }} />
    </Tabs>
  );
}
