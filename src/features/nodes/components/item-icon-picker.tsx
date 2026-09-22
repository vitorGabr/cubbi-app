import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { ITEM_ICONS, type ItemIconName, itemIconLabel } from '@/features/nodes/services/item-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { cn } from '@/shared/lib/cn';

type ItemIconPickerProps = {
  value: ItemIconName;
  onChange: (icon: ItemIconName) => void;
};

export function ItemIconPicker({ value, onChange }: ItemIconPickerProps) {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <View className="gap-3">
      <View className="h-47 items-center justify-center gap-2 rounded-2xl bg-tint-mint">
        <Icon3D name={value} size={112} />
        <Text className="font-sans-semibold text-sm text-foreground">{itemIconLabel(value)}</Text>
      </View>
      <Text className="font-sans-semibold text-footnote text-muted-foreground">
        {t('nodes:itemIconPicker.chooseIcon')}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {ITEM_ICONS.map((icon) => (
          <Pressable
            accessibilityLabel={itemIconLabel(icon.name)}
            accessibilityRole="radio"
            accessibilityState={{ selected: icon.name === value }}
            className={cn(
              'h-16 w-16 items-center justify-center rounded-lg border-2 active:opacity-70',
              icon.name === value ? 'border-primary bg-tint-mint' : 'border-border-soft bg-card',
            )}
            key={icon.name}
            onPress={() => onChange(icon.name)}>
            <Icon3D name={icon.name} size={44} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
