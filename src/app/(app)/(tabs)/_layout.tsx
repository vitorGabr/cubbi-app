import { type BottomTabBarProps, Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

import { CommandTabBar } from '@/features/command/components/command-tab-bar';
import { TabIcon } from '@/features/command/components/tab-icon';

export default function TabsLayout() {
  const { t } = useTranslation('nodes');

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props: BottomTabBarProps) => <CommandTabBar {...props} />}>
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.home'),
          tabBarIcon: ({ color, size }) => <TabIcon color={color} name="home" size={size} />,
        }}
      />
      <Tabs.Screen
        name="share"
        options={{
          title: t('tabs.share'),
          tabBarIcon: ({ color, size }) => <TabIcon color={color} name="share" size={size} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('tabs.more'),
          tabBarIcon: ({ color, size }) => <TabIcon color={color} name="more" size={size} />,
        }}
      />
    </Tabs>
  );
}
