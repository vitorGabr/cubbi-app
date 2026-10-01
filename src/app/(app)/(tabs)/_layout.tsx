import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { TabBar } from '@/shared/components/ui/tab-bar';

export default function TabsLayout() {
  const { t } = useTranslation(['nodes', 'common']);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
      }}
      tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="(home)" options={{ title: t('nodes:tabs.home') }} />
      <Tabs.Screen name="add" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ title: t('nodes:tabs.more') }} />
    </Tabs>
  );
}
