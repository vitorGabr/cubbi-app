import { type Href, router, Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NavIcon, type NavIconName } from '@/shared/components/ui/nav-icon';
import { ShareTabIcon } from '@/shared/components/ui/share-tab-icon';
import { cn } from '@/shared/lib/cn';

type TabItem = {
  route: string | null;
  labelKey: 'home' | 'share' | 'add' | 'more';
  icon: NavIconName | 'share';
  /** O ícone de "Adicionar" tem duas cores próprias: não recebe tint. */
  tinted: boolean;
  href?: Href;
};

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const TAB_ITEMS: TabItem[] = [
  { route: '(home)', labelKey: 'home', icon: 'home', tinted: true },
  { route: 'share', labelKey: 'share', icon: 'share', tinted: true },
  { route: null, labelKey: 'add', icon: 'add', tinted: false, href: '/nodes/create' },
  { route: 'settings', labelKey: 'more', icon: 'more', tinted: true },
];

const MIN_BOTTOM_PADDING = 10;
const ICON_SIZE = 28;

export function TabBar({ state, navigation }: TabBarProps) {
  const { t } = useTranslation('ui');
  const insets = useSafeAreaInsets();
  const activeRoute = state.routes[state.index]?.name;

  return (
    <View
      className="flex-row items-start justify-between border-t border-border-soft bg-card px-6 pt-1.5"
      style={{ paddingBottom: Math.max(insets.bottom, MIN_BOTTOM_PADDING) }}>
      {TAB_ITEMS.map((item) => {
        const focused = item.route !== null && item.route === activeRoute;
        const label = t(`tabBar.${item.labelKey}`);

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
            accessibilityLabel={label}
            accessibilityRole={item.route === null ? 'button' : 'tab'}
            accessibilityState={{ selected: focused }}
            className="w-20 items-center gap-0.5 py-1 active:opacity-70"
            key={item.labelKey}
            onPress={onPress}>
            <View className="h-9 items-center justify-center">
              {item.icon === 'share' ? (
                <ShareTabIcon focused={focused} />
              ) : (
                <NavIcon
                  name={item.icon}
                  size={ICON_SIZE}
                  tintColorClassName={
                    item.tinted
                      ? focused
                        ? 'accent-primary'
                        : 'accent-muted-foreground'
                      : undefined
                  }
                />
              )}
            </View>
            <Text
              className={cn(
                'text-xs leading-4',
                focused ? 'font-sans-bold text-primary' : 'font-sans-medium text-muted-foreground',
              )}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
