import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import type { NodePathItem } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

type NodeBreadcrumbProps = {
  path?: NodePathItem[];
  includeCurrent?: boolean;
  variant?: 'chips' | 'plain';
  highlightLast?: boolean;
};

export function NodeBreadcrumb({
  path = [],
  includeCurrent = true,
  variant = 'chips',
  highlightLast = false,
}: NodeBreadcrumbProps) {
  const visiblePath = includeCurrent ? path : path.slice(0, -1);
  const [inventory, ...ancestors] = visiblePath;

  if (!inventory) {
    return null;
  }

  if (variant === 'plain') {
    return (
      <ScrollView
        horizontal
        contentContainerClassName="items-center gap-1.5"
        showsHorizontalScrollIndicator={false}>
        {visiblePath.map((item, index) => {
          const isInventory = index === 0;
          const isLast = index === visiblePath.length - 1;

          return (
            <View className="flex-row items-center gap-1.5" key={item.id}>
              {index > 0 && <AppIcon color={colors.borderStrong} name="chevron-right" size={12} />}
              <Pressable
                accessibilityRole="link"
                className="active:opacity-60"
                onPress={() =>
                  router.push(isInventory ? `/inventories/${item.id}` : `/nodes/${item.id}`)
                }>
                <Text
                  className={cn(
                    'max-w-40 font-sans-bold text-[13px] text-muted-foreground-3',
                    highlightLast && isLast && 'text-accent-foreground',
                  )}
                  numberOfLines={2}>
                  {item.title}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </ScrollView>
    );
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
