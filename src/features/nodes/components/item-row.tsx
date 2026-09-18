import { type Href, Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { itemIconOf } from '@/features/nodes/services/item-icon';
import { thumbnailCacheKey } from '@/features/nodes/services/node-thumbnail';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { formatShortRelativeDate } from '@/shared/lib/date';

type ItemRowProps = {
  node: NodeListItem;

  subtitle?: string;

  showDate?: boolean;
  /** Destino ao tocar. No iOS 18+ a miniatura vira a origem da zoom transition. */
  href: Href;
  onLongPress?: () => void;
};

const THUMBNAIL_SIZE = 40;

export function ItemRow({ node, subtitle, showDate = true, href, onLongPress }: ItemRowProps) {
  return (
    <Link asChild push href={href}>
      <Pressable
        accessibilityHint={onLongPress ? 'Segure para ver mais opções' : undefined}
        accessibilityLabel={`Abrir ${node.title}`}
        accessibilityRole="button"
        className="min-h-14.5 flex-row items-center gap-3 px-4 py-2 active:bg-secondary"
        delayLongPress={300}
        onLongPress={onLongPress}>
        <Link.AppleZoom>
          {node.thumbnailUrl ? (
            <AppImage
              accessibilityLabel={`Foto de ${node.title}`}
              cachePolicy="disk"
              className="rounded-md bg-secondary"
              contentFit="cover"
              recyclingKey={node.id}
              source={{ uri: node.thumbnailUrl, cacheKey: thumbnailCacheKey(node.thumbnailUrl) }}
              style={{ width: THUMBNAIL_SIZE, height: THUMBNAIL_SIZE }}
              transition={150}
            />
          ) : (
            <Icon3D name={itemIconOf(node)} size={THUMBNAIL_SIZE} />
          )}
        </Link.AppleZoom>
        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-subhead leading-5 text-foreground" numberOfLines={1}>
            {node.title}
          </Text>
          {subtitle ? (
            <Text
              className="font-sans text-footnote leading-4.5 text-muted-foreground"
              numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {showDate ? (
          <Text className="font-sans text-footnote text-muted-foreground">
            {formatShortRelativeDate(node.updatedAt)}
          </Text>
        ) : null}
        <AppIcon colorClassName="accent-muted-foreground-3" name="chevron-right" size={16} />
      </Pressable>
    </Link>
  );
}
