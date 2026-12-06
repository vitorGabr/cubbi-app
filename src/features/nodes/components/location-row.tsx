import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { environmentIconOf, itemCountLabel } from '@/features/nodes/services/environment';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import { thumbnailCacheKey } from '@/features/nodes/services/node-thumbnail';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { GlyphTile } from '@/shared/components/ui/glyph';

type LocationRowProps = {
  node: NodeListItem;
  subtitle?: string;
  onPress: () => void;
};

const VISUAL_SIZE = 44;

export function LocationRow({ node, subtitle, onPress }: LocationRowProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const isRoot = node.parentId === null;

  return (
    <Pressable
      accessibilityHint={t('nodes:location.openHint')}
      accessibilityLabel={node.title}
      accessibilityRole="button"
      className="flex-row items-center gap-3 rounded-lg px-3 py-1.5 active:bg-secondary"
      onPress={onPress}>
      {node.thumbnailUrl && !isRoot ? (
        <AppImage
          accessibilityLabel={t('nodes:items.photoOf', { title: node.title })}
          cachePolicy="disk"
          className="rounded-md bg-secondary"
          contentFit="cover"
          recyclingKey={node.id}
          source={{ uri: node.thumbnailUrl, cacheKey: thumbnailCacheKey(node.thumbnailUrl) }}
          style={{ width: VISUAL_SIZE, height: VISUAL_SIZE }}
        />
      ) : (
        <GlyphTile name={isRoot ? environmentIconOf(node) : itemIconOf(node)} size={VISUAL_SIZE} />
      )}
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-subhead text-foreground" numberOfLines={1}>
          {node.title}
        </Text>
        <Text className="font-sans text-footnote text-muted-foreground" numberOfLines={1}>
          {subtitle ?? itemCountLabel(node.childrenCount)}
        </Text>
      </View>
      <AppIcon colorClassName="accent-muted-foreground-3" name="chevron-right" size={16} />
    </Pressable>
  );
}
