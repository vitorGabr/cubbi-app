import { Tabs } from 'expo-router';
import { Text } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors, fonts } from '@/shared/design/theme';

const tabIcons: Record<string, AppIconName> = {
  index: 'inventory',
  rooms: 'category',
  settings: 'person',
};

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.subtle,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          height: 76,
          paddingTop: 10,
          paddingBottom: 12,
          borderTopWidth: 1,
          borderTopColor: colors.lineSoft,
          backgroundColor: colors.surface,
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
      <Tabs.Screen name="rooms" options={{ title: 'Cômodos' }} />
      <Tabs.Screen name="settings" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}
