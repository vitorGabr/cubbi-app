import { router } from 'expo-router';
import { type BottomTabBarProps, BottomTabBarHeightCallbackContext } from 'expo-router/js-tabs';
import { use } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import { CommandLauncher } from '@/features/command/components/command-field';
import { useAddFlow } from '@/features/command/hooks/use-add-flow';
import { cn } from '@/shared/lib/cn';

const TAB_ICON_SIZE = 24;
const BAR_MIN_BOTTOM_PADDING = 12;

export function CommandTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const { t } = useTranslation('command');
  const addFlow = useAddFlow();
  const reportHeight = use(BottomTabBarHeightCallbackContext);
  const [activeColor, inactiveColor] = useCSSVariable([
    '--color-pill-foreground',
    '--color-muted-foreground',
  ]) as string[];

  return (
    <View
      className="gap-2.5 bg-background px-4 pt-2"
      style={{ paddingBottom: Math.max(insets.bottom, BAR_MIN_BOTTOM_PADDING) }}
      onLayout={(event) => reportHeight?.(event.nativeEvent.layout.height)}>
      <CommandLauncher onAdd={addFlow.open} onSearch={openSearch} onVoice={openVoice} />
      <View
        accessibilityLabel={t('tabs.label')}
        accessibilityRole="tablist"
        className="flex-row justify-center gap-7.5">
        {state.routes.map((route, index) => {
          const focused = index === state.index;
          const options = descriptors[route.key]?.options;
          const label = options?.tabBarAccessibilityLabel ?? options?.title ?? route.name;

          function press(): void {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          }

          return (
            <Pressable
              accessibilityLabel={label}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              className={cn(
                'h-12 w-21 items-center justify-center rounded-full',
                focused ? 'bg-pill' : 'active:bg-secondary',
              )}
              key={route.key}
              testID={options?.tabBarButtonTestID}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              onPress={press}>
              {options?.tabBarIcon?.({
                focused,
                color: (focused ? activeColor : inactiveColor) ?? '',
                size: TAB_ICON_SIZE,
              })}
            </Pressable>
          );
        })}
      </View>
      {addFlow.sheets}
    </View>
  );
}

function openSearch(): void {
  router.push('/search');
}

function openVoice(): void {
  router.push('/voice');
}
