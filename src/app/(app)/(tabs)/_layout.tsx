import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors, fonts } from '@/shared/design/theme';

const tabIcons: Record<string, AppIconName> = {
  index: 'inventory',
  places: 'folder',
  settings: 'person',
};

const tabBarContentHeight = 64;
const minTabBarPaddingBottom = 12;

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const paddingBottom = Math.max(insets.bottom, minTabBarPaddingBottom);

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground3,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          height: tabBarContentHeight + paddingBottom,
          paddingTop: 10,
          paddingBottom,
          borderTopWidth: 1,
          borderTopColor: colors.borderSoft,
          backgroundColor: colors.card,
          elevation: 0,
        },
        tabBarItemStyle: { gap: 4 },
        tabBarIcon: ({ color }) => (
          <AppIcon color={color} name={tabIcons[route.name] ?? 'inventory'} size={22} />
        ),
        tabBarLabel: ({ children, color, focused }) => (
          <Text
            style={{
              fontFamily: focused ? fonts.bold : fonts.semibold,
              fontSize: 11,
              color,
            }}>
            {children}
          </Text>
        ),
      })}>
      <Tabs.Screen name="index" options={{ title: 'Itens' }} />
      <Tabs.Screen name="places" options={{ title: 'Locais' }} />
      <Tabs.Screen name="settings" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}
