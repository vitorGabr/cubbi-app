import { Pressable, Text, View } from 'react-native';

import { ITEM_ICONS, type ItemIconName } from '@/features/nodes/services/item-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { cn } from '@/shared/lib/cn';

type ItemIconPickerProps = {
  value: ItemIconName;
  onChange: (icon: ItemIconName) => void;
};

export function ItemIconPicker({ value, onChange }: ItemIconPickerProps) {
  return (
    <View className="gap-3">
      <View className="h-[188px] items-center justify-center gap-2 rounded-2xl bg-tint-mint">
        <Icon3D name={value} size={112} />
        <Text className="font-sans-semibold text-[14px] text-foreground">
          {ITEM_ICONS.find((icon) => icon.name === value)?.label}
        </Text>
      </View>
      <Text className="font-sans-semibold text-[13px] text-muted-foreground">
        Escolha o ícone do item
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {ITEM_ICONS.map((icon) => (
          <Pressable
            accessibilityLabel={icon.label}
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
