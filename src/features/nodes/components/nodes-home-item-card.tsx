import { Pressable, Text, View } from 'react-native';

import type { NodeListItem } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { colors, shadows } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';
import { formatRelativeDate } from '@/shared/lib/date';

type NodesHomeItemCardProps = {
  node: NodeListItem;
  /** Caminho até o pai direto; vazio quando os ancestrais não estão em mãos. */
  location: string;
  onPress: () => void;
  onLongPress?: () => void;
};

export function NodesHomeItemCard({
  node,
  location,
  onPress,
  onLongPress,
}: NodesHomeItemCardProps) {
  // Sem `kind` no contrato, guardar algo dentro é o que faz o node virar pasta na interface.
  const isFolder = node.childrenCount > 0;

  return (
    <Pressable
      accessibilityHint={onLongPress ? 'Segure para ver mais opções' : undefined}
      accessibilityLabel={`Abrir ${node.title}`}
      accessibilityRole="button"
      className="flex-row items-center gap-4 rounded-xl bg-white p-3 active:opacity-75"
      delayLongPress={300}
      style={{ boxShadow: shadows.card }}
      onLongPress={onLongPress}
      onPress={onPress}>
      <View
        className={cn(
          'h-15 w-15 items-center justify-center overflow-hidden rounded-xl',
          isFolder ? 'bg-accent' : 'bg-secondary',
        )}>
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
            color={isFolder ? colors.accentForeground : colors.mutedForeground3}
            name={isFolder ? 'folder' : 'item'}
            size={26}
            strokeWidth={1.9}
          />
        )}
      </View>

      <View className="min-w-0 flex-1 gap-0.5">
        <View className="flex-row items-start gap-2">
          <Text
            className="min-w-0 flex-1 font-sans-extrabold text-[18px] leading-6 text-foreground"
            numberOfLines={2}>
            {node.title}
          </Text>
          {/* `mt-0.5` centra a pílula na primeira linha do título, não na caixa da linha. */}
          {isFolder ? (
            <View className="mt-0.5 h-5 items-center justify-center rounded-full bg-accent px-2.5">
              <Text className="font-sans-bold text-[12px] text-accent-foreground">
                {node.childrenCount} {node.childrenCount === 1 ? 'item' : 'itens'}
              </Text>
            </View>
          ) : null}
        </View>

        {location ? (
          <View className="flex-row items-center gap-1.5">
            <AppIcon color={colors.primary} name="location" size={15} strokeWidth={2.2} />
            <Text
              className="min-w-0 flex-1 font-sans text-[15px] text-muted-foreground-2"
              numberOfLines={1}>
              {location}
            </Text>
          </View>
        ) : null}

        <Text className="font-sans text-[13px] text-muted-foreground-3">
          {formatRelativeDate(node.createdAt)}
        </Text>
      </View>

      <AppIcon color={colors.borderStrong} name="chevron-right" size={22} strokeWidth={2.2} />
    </Pressable>
  );
}
