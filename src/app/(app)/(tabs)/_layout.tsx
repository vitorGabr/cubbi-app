import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { colors, fonts } from '@/shared/design/theme';

const tabIcons: Record<string, AppIconName> = {
  index: 'home',
  places: 'category',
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
          <AppIcon color={color} name={tabIcons[route.name] ?? 'inventory'} size={24} />
        ),
        tabBarLabel: ({ children, color, focused }) => (
          <Text
            style={{
              fontFamily: focused ? fonts.bold : fonts.semibold,
              fontSize: 12,
              color,
            }}>
            {children}
          </Text>
        ),
      })}>
      <Tabs.Screen name="index" options={{ title: 'Início' }} />
      <Tabs.Screen name="places" options={{ title: 'Espaços' }} />
      <Tabs.Screen name="settings" options={{ title: 'Perfil' }} />
      {/*
        A busca é rota de aba por causa do item destacado do iOS 26 (ver `_layout.ios.tsx`).
        Aqui ela continua sendo só um destino de push, então fica fora da barra.
      */}
      <Tabs.Screen name="search" options={{ href: null }} />
    </Tabs>
  );
}
