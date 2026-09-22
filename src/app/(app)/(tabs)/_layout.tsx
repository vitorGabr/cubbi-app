import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { TabBar } from '@/shared/components/ui/tab-bar';
import { useColors } from '@/shared/hooks/use-colors';

export default function TabsLayout() {
  const { t } = useTranslation(['nodes', 'common']);
  const colors = useColors();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        sceneStyle: { backgroundColor: colors.background },
      }}
      tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="(home)" options={{ title: t('nodes:tabs.home') }} />
      <Tabs.Screen name="add" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ title: t('nodes:tabs.more') }} />
    </Tabs>
  );
}
