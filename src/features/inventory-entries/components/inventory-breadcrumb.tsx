import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import type { InventoryEntryPathItem } from '@/features/inventory-entries/types/inventory-entry.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';

type InventoryBreadcrumbProps = {
  inventoryId: string;
  inventoryName: string;
  path?: InventoryEntryPathItem[];
  includeCurrent?: boolean;
};

export function InventoryBreadcrumb({
  inventoryId,
  inventoryName,
  path = [],
  includeCurrent = true,
}: InventoryBreadcrumbProps) {
  const visiblePath = includeCurrent ? path : path.slice(0, -1);

  return (
    <ScrollView
      horizontal
      contentContainerClassName="items-center gap-2"
      showsHorizontalScrollIndicator={false}>
      <Pressable
        accessibilityRole="link"
        className="rounded-full bg-brand-soft px-3 py-1.5 active:opacity-70"
        onPress={() => router.push(`/inventories/${inventoryId}`)}>
        <Text className="font-jakarta-bold text-xs text-brand-strong">{inventoryName}</Text>
      </Pressable>
      {visiblePath.map((item) => (
        <View className="flex-row items-center gap-2" key={item.id}>
          <AppIcon color={colors.lineStrong} name="chevron-right" size={12} />
          <Pressable
            accessibilityRole="link"
            className="rounded-full border border-line bg-white px-3 py-1.5 active:opacity-70"
            onPress={() => router.push(`/inventories/${inventoryId}/entries/${item.id}`)}>
            <Text className="max-w-36 font-jakarta-semibold text-xs text-label" numberOfLines={1}>
              {item.title}
            </Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}
