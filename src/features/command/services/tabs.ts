import type { Href } from 'expo-router';

import type { AppIconName } from '@/shared/components/ui/app-icon';

type AppTab = {
  name: string;
  href: Href;
  icon: AppIconName;
  symbol: string;
  selectedSymbol: string;
  labelKey: 'tabs.home' | 'tabs.share' | 'tabs.more';
};

export const APP_TABS = [
  {
    name: '(home)',
    href: '/',
    icon: 'home',
    symbol: 'house',
    selectedSymbol: 'house.fill',
    labelKey: 'tabs.home',
  },
  {
    name: 'share',
    href: '/share',
    icon: 'users',
    symbol: 'person.2',
    selectedSymbol: 'person.2.fill',
    labelKey: 'tabs.share',
  },
  {
    name: 'settings',
    href: '/settings',
    icon: 'grid',
    symbol: 'square.grid.2x2',
    selectedSymbol: 'square.grid.2x2.fill',
    labelKey: 'tabs.more',
  },
] as const satisfies readonly AppTab[];

export const TAB_RAIL_METRICS = { tabWidth: 66, tabHeight: 44, gap: 20 } as const;

export function tabRailWidth(count: number, tabWidth: number, gap: number): number {
  if (count <= 0) return 0;
  return count * tabWidth + (count - 1) * gap;
}

export function tabIndicatorOffset(index: number, tabWidth: number, gap: number): number {
  return Math.max(index, 0) * (tabWidth + gap);
}
