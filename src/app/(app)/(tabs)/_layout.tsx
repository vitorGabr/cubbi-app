import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors, fonts } from '@/shared/design/theme';

const tabIcons: Record<string, AppIconName> = {
  index: 'inventory',
  rooms: 'category',
  settings: 'person',
};

/** Altura da barra sem contar a área reservada ao home indicator / barra de gestos. */
const tabBarContentHeight = 64;
/** Respiro usado só em aparelhos sem home indicator, onde o inset é zero. */
const minTabBarPaddingBottom = 12;

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const paddingBottom = Math.max(insets.bottom, minTabBarPaddingBottom);

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.subtle,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          // A altura fixa anulava o inset que a tab bar aplica sozinha, deixando
          // os labels colados no home indicator do iPhone.
          height: tabBarContentHeight + paddingBottom,
          paddingTop: 10,
          paddingBottom,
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
