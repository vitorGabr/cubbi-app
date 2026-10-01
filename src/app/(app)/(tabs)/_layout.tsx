import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useCSSVariable } from 'uniwind';

import { TabBar } from '@/shared/components/ui/tab-bar';

export default function TabsLayout() {
  const { t } = useTranslation(['nodes', 'common']);
  const backgroundColor = useCSSVariable('--color-background') as string;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        sceneStyle: { backgroundColor },
      }}
      tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="(home)" options={{ title: t('nodes:tabs.home') }} />
      <Tabs.Screen name="add" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ title: t('nodes:tabs.more') }} />
    </Tabs>
  );
}
