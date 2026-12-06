import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

import { CommandBar } from '@/features/command/components/command-bar';
import { CommandLauncher } from '@/features/command/components/command-field';
import { type TabPill, TabPills } from '@/features/command/components/tab-pills';
import { useAddMenu } from '@/features/command/hooks/use-add-menu';
import { tabIconFor, tabLabelKeyFor } from '@/features/command/services/tabs';

export function AppTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { t } = useTranslation('nodes');
  const addMenu = useAddMenu();

  const tabs: TabPill[] = state.routes.map((route, index) => {
    const focused = index === state.index;

    return {
      key: route.key,
      icon: tabIconFor(route.name),
      label: t(tabLabelKeyFor(route.name)),
      focused,
      onPress: () => {
        const event = emitter.emit({
          type: 'tabPress',
          target: route.key,
          canPreventDefault: true,
        });
        if (!focused && !event.defaultPrevented) {
          navigateToTab(route.key);
        }
      },
      onLongPress: () => emitter.emit({ type: 'tabLongPress', target: route.key }),
    };
  });

  return (
    <>
      <CommandBar>
        <CommandLauncher
          onAdd={addMenu.open}
          onOpen={() => router.push('/search')}
          onVoice={() => router.push('/voice')}
        />
        <TabPills tabs={tabs} />
      </CommandBar>
      {addMenu.sheets}
    </>
  );
}
