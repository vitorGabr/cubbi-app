import { type Href, router, Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d/icon-3d';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

type TabItem = {
  /** Nome da rota da aba, ou `null` para o botão central que só empurra uma tela. */
  route: string | null;
  label: string;
  icon: AppIconName;
  href?: Href;
};

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

// Três abas fixas do design v2. "Adicionar" não é uma tela: abre "Novo item" como modal.
const TAB_ITEMS: TabItem[] = [
  { route: 'index', label: 'Início', icon: 'home' },
  { route: null, label: 'Adicionar', icon: 'add-circle', href: '/nodes/create' },
  { route: 'settings', label: 'Mais', icon: 'more' },
];

const MIN_BOTTOM_PADDING = 10;

export function TabBar({ state, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const activeRoute = state.routes[state.index]?.name;

  return (
    <View
      className="flex-row items-start justify-between border-t border-border-soft bg-card px-6 pt-1.5"
      style={{ paddingBottom: Math.max(insets.bottom, MIN_BOTTOM_PADDING) }}>
      {TAB_ITEMS.map((item) => {
        const focused = item.route !== null && item.route === activeRoute;
        const color = focused ? colors.primary : colors.mutedForeground;

        function onPress(): void {
          if (item.route === null) {
            if (item.href) {
              router.push(item.href);
            }
            return;
          }
          const route = state.routes.find((entry) => entry.name === item.route);
          if (!route) {
            return;
          }
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        }

        return (
          <Pressable
            accessibilityLabel={item.label}
            accessibilityRole={item.route === null ? 'button' : 'tab'}
            accessibilityState={{ selected: focused }}
            className="w-20 items-center gap-0.5 py-1 active:opacity-70"
            key={item.label}
            onPress={onPress}>
            {item.route === null ? (
              <View className="h-[54px] items-center justify-center">
                <Icon3D name="adicionar" size={54} />
              </View>
            ) : (
              <>
                <View className="h-9 items-center justify-center">
                  <AppIcon
                    color={color}
                    name={item.icon}
                    size={26}
                    strokeWidth={focused ? 2.4 : 2}
                  />
                </View>
                <Text
                  className={cn(
                    'text-[12px] leading-4',
                    focused ? 'font-sans-bold' : 'font-sans-medium',
                  )}
                  style={{ color }}>
                  {item.label}
                </Text>
              </>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
