import type { Href } from 'expo-router';

import type { AppIconName } from '@/shared/components/ui/app-icon';

type AppTab = {
  name: string;
  href: Href;
  icon: AppIconName;
  labelKey: 'tabs.home' | 'tabs.share' | 'tabs.more';
};

export const APP_TABS = [
  { name: '(home)', href: '/', icon: 'home', labelKey: 'tabs.home' },
  { name: 'share', href: '/share', icon: 'users', labelKey: 'tabs.share' },
  { name: 'settings', href: '/settings', icon: 'grid', labelKey: 'tabs.more' },
] as const satisfies readonly AppTab[];

export const TAB_RAIL_METRICS = { tabWidth: 66, tabHeight: 44, gap: 20 } as const;

export function tabIndicatorOffset(index: number, tabWidth: number, gap: number): number {
  return Math.max(index, 0) * (tabWidth + gap);
}
