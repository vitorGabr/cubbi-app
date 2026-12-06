import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';

type ItemPrimaryActionsProps = {
  nodeId: string;
  onMove: () => void;
};

type PrimaryAction = {
  key: string;
  icon: AppIconName;
  label: string;
  onPress: () => void;
};

export function ItemPrimaryActions({ nodeId, onMove }: ItemPrimaryActionsProps) {
  const { t } = useTranslation(['nodes']);
  const actions: PrimaryAction[] = [
    { key: 'move', icon: 'move', label: t('nodes:itemDetails.move'), onPress: onMove },
    {
      key: 'lend',
      icon: 'person',
      label: t('nodes:itemDetails.lend'),
      onPress: () => router.push(`/nodes/${nodeId}/lend`),
    },
    {
      key: 'share',
      icon: 'share',
      label: t('nodes:itemDetails.share'),
      onPress: () => router.push(`/nodes/${nodeId}/share-location`),
    },
  ];

  return (
    <View className="flex-row gap-2.5">
      {actions.map((action) => (
        <Pressable
          accessibilityLabel={action.label}
          accessibilityRole="button"
          className="h-18 flex-1 items-center justify-center gap-1.5 rounded-2xl border border-border bg-card px-1 active:bg-secondary"
          key={action.key}
          onPress={action.onPress}>
          <AppIcon name={action.icon} size={22} strokeWidth={1.8} />
          <Text
            className="text-center font-sans-medium text-footnote text-foreground"
            numberOfLines={1}>
            {action.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
