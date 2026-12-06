import type { AppIconName } from '@/shared/components/ui/app-icon';

const TABS = {
  '(home)': { icon: 'home', labelKey: 'tabs.home' },
  share: { icon: 'users', labelKey: 'tabs.share' },
  settings: { icon: 'grid', labelKey: 'tabs.more' },
} as const satisfies Record<string, { icon: AppIconName; labelKey: string }>;

type TabRouteName = keyof typeof TABS;

function isTabRouteName(name: string): name is TabRouteName {
  return name in TABS;
}

export function tabIconFor(routeName: string): AppIconName {
  return isTabRouteName(routeName) ? TABS[routeName].icon : 'home';
}

export function tabLabelKeyFor(routeName: string): (typeof TABS)[TabRouteName]['labelKey'] {
  return isTabRouteName(routeName) ? TABS[routeName].labelKey : 'tabs.home';
}
