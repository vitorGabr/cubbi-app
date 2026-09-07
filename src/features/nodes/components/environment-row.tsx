import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { environmentIconOf, itemCountLabel } from '@/features/nodes/services/environment';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

type EnvironmentRowProps = {
  node: NodeListItem;
  /** Substitui o chevron (radio no seletor de ambiente). */
  trailing?: ReactNode;
  selected?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
};

/** Linha de ambiente: ícone 3D, nome e contagem. Usada na lista e no sheet "Onde está?". */
export function EnvironmentRow({
  node,
  trailing,
  selected = false,
  onPress,
  onLongPress,
}: EnvironmentRowProps) {
  return (
    <Pressable
      accessibilityLabel={node.title}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={cn(
        'flex-row items-center gap-3 rounded-lg border-[1.5px] px-3 py-1.5 active:bg-secondary',
        selected ? 'border-primary bg-accent' : 'border-transparent',
      )}
      delayLongPress={300}
      onLongPress={onLongPress}
      onPress={onPress}>
      <Icon3D name={environmentIconOf(node)} size={44} />
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-[15px] text-foreground" numberOfLines={1}>
          {node.title}
        </Text>
        <Text className="font-sans text-[13px] text-muted-foreground">
          {itemCountLabel(node.childrenCount)}
        </Text>
      </View>
      {trailing ?? <AppIcon color={colors.mutedForeground3} name="chevron-right" size={16} />}
    </Pressable>
  );
}
