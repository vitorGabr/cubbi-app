import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { ItemPreview, NODE_PREVIEW_SIZE } from '@/features/nodes/components/node-preview';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import { thumbnailCacheKey } from '@/features/nodes/services/node-thumbnail';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import type { NodeMenu } from '@/shared/components/ui/action-sheet';
import { AppImage } from '@/shared/components/ui/app-image';
import { ContextMenu } from '@/shared/components/ui/context-menu';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { HighlightedText } from '@/shared/components/ui/highlighted-text';

type SearchResultRowProps = {
  node: NodeListItem;
  highlight: string;
  location: string;
  onPress?: () => void;
  menu?: NodeMenu;
};

const THUMBNAIL_SIZE = 48;

export function SearchResultRow({
  node,
  highlight,
  location,
  onPress,
  menu,
}: SearchResultRowProps) {
  const { t } = useTranslation(['nodes', 'common']);

  return (
    <ContextMenu
      href={`/nodes/${node.id}`}
      menu={menu}
      preview={<ItemPreview node={node} />}
      previewSize={NODE_PREVIEW_SIZE}
      onPress={onPress}>
      <Pressable
        accessibilityLabel={t('nodes:items.open', { title: node.title })}
        accessibilityRole="button"
        className="flex-row items-center gap-3.5 py-2 active:opacity-70">
        {node.thumbnailUrl ? (
          <AppImage
            accessibilityLabel={t('nodes:items.photoOf', { title: node.title })}
            cachePolicy="disk"
            className="rounded-md bg-placeholder"
            contentFit="cover"
            recyclingKey={node.id}
            source={{ uri: node.thumbnailUrl, cacheKey: thumbnailCacheKey(node.thumbnailUrl) }}
            style={{ width: THUMBNAIL_SIZE, height: THUMBNAIL_SIZE }}
            transition={150}
          />
        ) : (
          <GlyphTile name={itemIconOf(node)} size={THUMBNAIL_SIZE} />
        )}
        <View className="min-w-0 flex-1 gap-0.75">
          <HighlightedText
            className="font-sans-medium text-subhead text-foreground"
            highlight={highlight}
            numberOfLines={2}
            text={node.title}
          />
          {location ? (
            <Text className="font-sans text-footnote text-muted-foreground" numberOfLines={1}>
              {location}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </ContextMenu>
  );
}
