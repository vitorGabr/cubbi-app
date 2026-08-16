import { Pressable, Text, View } from 'react-native';

import type { NodeListItem } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { colors } from '@/shared/design/theme';

type NodeDetailChildCardProps = {
  node: NodeListItem;
  onPress: () => void;
  onLongPress: () => void;
};

export function NodeDetailChildCard({ node, onPress, onLongPress }: NodeDetailChildCardProps) {
  return (
    <Pressable
      accessibilityHint="Segure para ver mais opções"
      accessibilityLabel={`Abrir ${node.title}`}
      accessibilityRole="button"
      className="min-h-17.5 flex-row items-center gap-3.5 rounded-xl bg-background px-3.5 py-3 active:opacity-75"
      delayLongPress={300}
      onLongPress={onLongPress}
      onPress={onPress}>
      <View className="h-12 w-12 items-center justify-center overflow-hidden rounded-md bg-secondary">
        {node.thumbnailUrl ? (
          <AppImage
            accessibilityLabel={`Foto de ${node.title}`}
            cachePolicy="memory-disk"
            className="h-full w-full"
            contentFit="cover"
            recyclingKey={node.id}
            source={node.thumbnailUrl}
            transition={180}
          />
        ) : (
          <AppIcon
            color={colors.mutedForeground3}
            name={node.childrenCount > 0 ? 'folder' : 'description'}
            size={24}
          />
        )}
      </View>

      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="font-sans-bold text-[17px] leading-6 text-foreground" numberOfLines={1}>
          {node.title}
        </Text>
        <Text className="font-sans text-sm text-muted-foreground-3" numberOfLines={1}>
          {node.description ||
            (node.childrenCount > 0 ? `${node.childrenCount} itens dentro` : 'só descrição')}
        </Text>
      </View>

      <AppIcon color={colors.borderStrong} name="chevron-right" size={18} strokeWidth={2.5} />
    </Pressable>
  );
}
