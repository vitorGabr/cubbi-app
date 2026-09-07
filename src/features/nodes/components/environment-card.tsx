import { Pressable, Text, View } from 'react-native';

import {
  environmentIconOf,
  environmentTintOf,
  itemCountLabel,
} from '@/features/nodes/services/environment';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { colors } from '@/shared/design/theme';
import { tintBackgroundClass } from '@/shared/design/tints';
import { cn } from '@/shared/lib/cn';

type EnvironmentCardProps = {
  node: NodeListItem;
  onPress: () => void;
  onLongPress?: () => void;
};

/** Card pastel da grade "Meus ambientes" da Home. */
export function EnvironmentCard({ node, onPress, onLongPress }: EnvironmentCardProps) {
  return (
    <Pressable
      accessibilityHint={onLongPress ? 'Segure para ver mais opções' : undefined}
      accessibilityLabel={`Abrir ${node.title}`}
      accessibilityRole="button"
      className={cn(
        'flex-1 gap-2 rounded-xl px-3.5 py-3 active:opacity-80',
        tintBackgroundClass[environmentTintOf(node)],
      )}
      delayLongPress={300}
      onLongPress={onLongPress}
      onPress={onPress}>
      <View className="flex-row items-start justify-between">
        <Icon3D name={environmentIconOf(node)} size={56} />
        <View className="pt-5">
          <AppIcon color={colors.brand} name="chevron-right" size={14} strokeWidth={2.4} />
        </View>
      </View>
      <View>
        <Text className="font-sans-bold text-[16px] leading-5 text-foreground" numberOfLines={1}>
          {node.title}
        </Text>
        <Text className="mt-0.5 font-sans text-[14px] text-muted-foreground">
          {itemCountLabel(node.childrenCount)}
        </Text>
      </View>
    </Pressable>
  );
}
