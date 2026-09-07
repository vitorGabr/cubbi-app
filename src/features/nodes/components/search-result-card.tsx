import { Pressable, Text, View } from 'react-native';

import type { NodeListItem } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { HighlightedText } from '@/shared/components/ui/highlighted-text';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import { colors } from '@/shared/design/theme';

type SearchResultCardProps = {
  node: NodeListItem;
  highlight: string;
  /** "Quarto · gaveta da mesa": ambiente e observação, quando existem. */
  location: string;
  onPress: () => void;
  onLongPress?: () => void;
};

const THUMBNAIL_SIZE = 52;

export function SearchResultCard({
  node,
  highlight,
  location,
  onPress,
  onLongPress,
}: SearchResultCardProps) {
  return (
    <Pressable
      accessibilityLabel={`Abrir ${node.title}`}
      accessibilityRole="button"
      className="flex-row items-center gap-3.5 rounded-xl border border-border-soft bg-card px-3.5 py-3 shadow-card active:bg-secondary"
      delayLongPress={300}
      onLongPress={onLongPress}
      onPress={onPress}>
      {node.thumbnailUrl ? (
        <AppImage
          accessibilityLabel={`Foto de ${node.title}`}
          cachePolicy="disk"
          className="rounded-md bg-secondary"
          contentFit="cover"
          recyclingKey={node.id}
          source={{ uri: node.thumbnailUrl, cacheKey: `thumb-${node.id}` }}
          style={{ width: THUMBNAIL_SIZE, height: THUMBNAIL_SIZE }}
          transition={150}
        />
      ) : (
        <View className="h-[52px] w-[52px] items-center justify-center rounded-md bg-secondary">
          <Icon3D name={itemIconOf(node)} size={40} />
        </View>
      )}
      <View className="min-w-0 flex-1">
        <HighlightedText
          className="font-sans-bold text-[16px] leading-[21px] text-foreground"
          highlight={highlight}
          numberOfLines={2}
          text={node.title}
        />
        {location ? (
          <View className="mt-1 flex-row items-center gap-1.5">
            <Icon3D name="localizacao" size={18} />
            <Text
              className="min-w-0 flex-1 font-sans-semibold text-[13px] text-primary"
              numberOfLines={1}>
              {location}
            </Text>
          </View>
        ) : null}
      </View>
      <AppIcon color={colors.mutedForeground3} name="chevron-right" size={16} />
    </Pressable>
  );
}
