import { Pressable, Text, View } from 'react-native';

import type { Inventory } from '@/features/inventories/types/inventory.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';

type InventoryCardProps = {
  inventory: Inventory;
  onPress: () => void;
};

export function InventoryCard({ inventory, onPress }: InventoryCardProps) {
  return (
    <Pressable
      accessibilityLabel={`Abrir inventário ${inventory.name}`}
      accessibilityRole="button"
      className="flex-row items-center gap-3.5 rounded-tile border border-line-soft bg-white p-4 active:opacity-75"
      onPress={onPress}>
      <View className="h-12 w-12 -rotate-4 items-center justify-center rounded-icon bg-brand-soft">
        <AppIcon color={colors.brandStrong} name="home" size={24} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="font-jakarta-bold text-[17px] text-ink" numberOfLines={1}>
          {inventory.name}
        </Text>
        <Text className="mt-0.5 font-jakarta text-[13px] text-muted" numberOfLines={2}>
          {inventory.description || 'Organize seus itens, cômodos e pastas.'}
        </Text>
      </View>
      <AppIcon color={colors.lineStrong} name="chevron-right" size={16} />
    </Pressable>
  );
}
