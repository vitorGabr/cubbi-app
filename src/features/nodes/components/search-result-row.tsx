import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { ItemPreview, NODE_PREVIEW_SIZE } from '@/features/nodes/components/node-preview';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import { thumbnailCacheKey } from '@/features/nodes/services/node-thumbnail';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import type { NodeMenu } from '@/shared/components/ui/action-sheet';
import { AppImage } from '@/shared/components/ui/app-image';
import { ContextMenu } from '@/shared/components/ui/context-menu';
import { HighlightedText } from '@/shared/components/ui/highlighted-text';
import { Icon3D } from '@/shared/components/ui/icon-3d';

type SearchResultRowProps = {
  node: NodeListItem;
  highlight: string;
  location: string;
  onPress?: () => void;
  menu?: NodeMenu;
};

const THUMBNAIL_SIZE = 48;
const ICON_SIZE = 34;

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
        className="min-h-16 flex-row items-center gap-3.5 rounded-lg px-2 py-2 active:bg-secondary">
        {node.thumbnailUrl ? (
          <AppImage
            accessibilityLabel={t('nodes:items.photoOf', { title: node.title })}
            cachePolicy="disk"
            className="rounded-md border border-border bg-secondary"
            contentFit="cover"
            recyclingKey={node.id}
            source={{ uri: node.thumbnailUrl, cacheKey: thumbnailCacheKey(node.thumbnailUrl) }}
            style={{ width: THUMBNAIL_SIZE, height: THUMBNAIL_SIZE }}
            transition={150}
          />
        ) : (
          <View className="size-12 items-center justify-center rounded-md border border-border bg-input">
            <Icon3D name={itemIconOf(node)} size={ICON_SIZE} />
          </View>
        )}
        <View className="min-w-0 flex-1 gap-0.75">
          <HighlightedText
            className="font-sans-medium text-subhead leading-5 text-foreground"
            highlight={highlight}
            highlightClassName="font-sans-bold text-primary"
            numberOfLines={2}
            text={node.title}
          />
          {location ? (
            <Text
              className="font-sans text-footnote leading-4.5 text-muted-foreground"
              numberOfLines={1}>
              {location}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </ContextMenu>
  );
}
