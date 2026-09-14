import { Tabs } from 'expo-router';

import { TabBar } from '@/shared/components/ui/tab-bar';
import { useColors } from '@/shared/design/use-colors';

export default function TabsLayout() {
  const colors = useColors();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        sceneStyle: { backgroundColor: colors.background },
      }}
      tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Início' }} />
      <Tabs.Screen name="settings" options={{ title: 'Mais' }} />
    </Tabs>
  );
}
