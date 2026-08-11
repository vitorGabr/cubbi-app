import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import type { NodePathItem } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';

type NodeBreadcrumbProps = {
  /** Caminho completo devolvido por `GET /nodes/:id/path` (raiz → node atual). */
  path?: NodePathItem[];
  includeCurrent?: boolean;
};

/** O primeiro item do caminho é sempre o inventário; os demais são nodes. */
export function NodeBreadcrumb({ path = [], includeCurrent = true }: NodeBreadcrumbProps) {
  const visiblePath = includeCurrent ? path : path.slice(0, -1);
  const [inventory, ...ancestors] = visiblePath;

  if (!inventory) {
    return null;
  }

  return (
    <ScrollView
      horizontal
      contentContainerClassName="items-center gap-2"
      showsHorizontalScrollIndicator={false}>
      <Pressable
        accessibilityRole="link"
        className="rounded-full bg-accent px-3 py-1.5 active:opacity-70"
        onPress={() => router.push(`/inventories/${inventory.id}`)}>
        <Text className="max-w-36 font-sans-bold text-xs text-accent-foreground" numberOfLines={1}>
          {inventory.title}
        </Text>
      </Pressable>
      {ancestors.map((item) => (
        <View className="flex-row items-center gap-2" key={item.id}>
          <AppIcon color={colors.borderStrong} name="chevron-right" size={12} />
          <Pressable
            accessibilityRole="link"
            className="rounded-full border border-border bg-white px-3 py-1.5 active:opacity-70"
            onPress={() => router.push(`/nodes/${item.id}`)}>
            <Text
              className="max-w-36 font-sans-semibold text-xs text-muted-foreground"
              numberOfLines={1}>
              {item.title}
            </Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}
