import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { Card } from '@/shared/components/ui/card';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import type { Icon3DName } from '@/shared/components/ui/icon-3d/icon-3d.catalog';
import { SectionTitle } from '@/shared/components/ui/section-title';

export type ItemQuickAddAction = {
  key: string;
  icon: Icon3DName;
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
};

type ItemQuickAddProps = {
  actions: ItemQuickAddAction[];
};

export function ItemQuickAdd({ actions }: ItemQuickAddProps) {
  const { t } = useTranslation(['nodes', 'common']);

  if (actions.length === 0) {
    return null;
  }

  return (
    <View className="gap-2.5">
      <SectionTitle title={t('nodes:itemDetails.quickAddTitle')} variant="overline" />
      <View className="flex-row gap-2.5">
        {actions.map((action) => (
          <Card
            accessibilityLabel={action.accessibilityLabel}
            className="flex-1 items-center gap-2 px-2 pb-3 pt-4"
            key={action.key}
            variant="filled"
            onPress={action.onPress}>
            <Icon3D name={action.icon} size={40} />
            <Text className="font-sans-bold text-footnote text-foreground" numberOfLines={1}>
              {action.label}
            </Text>
            <View className="absolute right-2 top-2 h-5 w-5 items-center justify-center rounded-full bg-primary">
              <AppIcon
                colorClassName="accent-primary-foreground"
                name="add"
                size={12}
                strokeWidth={3}
              />
            </View>
          </Card>
        ))}
      </View>
    </View>
  );
}
