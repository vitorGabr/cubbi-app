import { useTabTrigger } from 'expo-router/ui';
import { useTranslation } from 'react-i18next';
import { useCSSVariable, useUniwind } from 'uniwind';

import { GlassTabBarView } from '@/features/command/native/cubbi-glass-dock';
import { APP_TABS, TAB_RAIL_METRICS, tabRailWidth } from '@/features/command/services/tabs';

const { tabWidth, tabHeight, gap } = TAB_RAIL_METRICS;
const RAIL_SIZE = { width: tabRailWidth(APP_TABS.length, tabWidth, gap), height: tabHeight };

export function NativeTabRail() {
  const { t } = useTranslation('nodes');
  const { theme } = useUniwind();
  const { getTrigger, switchTab } = useTabTrigger({ name: APP_TABS[0].name });
  const [activeColor, inactiveColor, indicatorColor, lensTintColor] = useCSSVariable([
    '--color-foreground',
    '--color-command-inactive',
    '--color-command-tab-selected',
    '--color-command-lens',
  ]) as [string, string, string, string];
  const focusedIndex = APP_TABS.findIndex((tab) => getTrigger(tab.name)?.isFocused);

  function selectTab(index: number): void {
    const tab = APP_TABS[index];
    if (!tab) return;
    const trigger = getTrigger(tab.name);
    if (!trigger) return;
    if (!trigger.isFocused || (trigger.type === 'internal' && trigger.deep)) {
      switchTab(tab.name, {});
    }
  }

  if (!GlassTabBarView) return null;

  return (
    <GlassTabBarView
      activeColor={activeColor}
      colorScheme={theme === 'dark' ? 'dark' : 'light'}
      inactiveColor={inactiveColor}
      indicatorColor={indicatorColor}
      itemSpacing={gap}
      itemWidth={tabWidth}
      items={APP_TABS.map((tab) => ({
        symbol: tab.symbol,
        selectedSymbol: tab.selectedSymbol,
        label: t(tab.labelKey),
      }))}
      lensTintColor={lensTintColor}
      selectedIndex={Math.max(focusedIndex, 0)}
      style={RAIL_SIZE}
      onSelectTab={(event) => selectTab(event.nativeEvent.index)}
    />
  );
}
