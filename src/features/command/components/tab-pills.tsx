import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { cn } from '@/shared/lib/cn';
import { haptics } from '@/shared/lib/haptics';

export type TabPill = {
  key: string;
  icon: AppIconName;
  label: string;
  focused: boolean;
  onPress: () => void;
  onLongPress?: () => void;
};

export function TabPills({ tabs }: { tabs: readonly TabPill[] }) {
  const { t } = useTranslation('nodes');

  return (
    <View
      accessibilityLabel={t('commandBar.tabs')}
      accessibilityRole="tablist"
      className="flex-row justify-center gap-7.5">
      {tabs.map((tab) => (
        <Pressable
          accessibilityLabel={tab.label}
          accessibilityRole="tab"
          accessibilityState={{ selected: tab.focused }}
          className={cn(
            'h-12 w-21 items-center justify-center rounded-full',
            tab.focused ? 'bg-pill' : 'active:bg-secondary',
          )}
          key={tab.key}
          onLongPress={tab.onLongPress}
          onPress={() => {
            if (!tab.focused) haptics.selection();
            tab.onPress();
          }}>
          <AppIcon
            colorClassName={tab.focused ? 'accent-pill-foreground' : 'accent-muted-foreground'}
            name={tab.icon}
            size={24}
            strokeWidth={1.9}
          />
        </Pressable>
      ))}
    </View>
  );
}
