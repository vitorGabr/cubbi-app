import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { ItemPreview, NODE_PREVIEW_SIZE } from '@/features/nodes/components/node-preview';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import { thumbnailCacheKey } from '@/features/nodes/services/node-thumbnail';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import type { NodeMenu } from '@/shared/components/ui/action-sheet';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { ContextMenu } from '@/shared/components/ui/context-menu';
import { HighlightedText } from '@/shared/components/ui/highlighted-text';
import { Icon3D } from '@/shared/components/ui/icon-3d';

type SearchResultCardProps = {
  node: NodeListItem;
  highlight: string;

  location: string;
  onPress?: () => void;
  menu?: NodeMenu;
};

const THUMBNAIL_SIZE = 52;

export function SearchResultCard({
  node,
  highlight,
  location,
  onPress,
  menu,
}: SearchResultCardProps) {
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
        className="flex-row items-center gap-3.5 rounded-xl border border-border-soft bg-card px-3.5 py-3 shadow-card active:bg-secondary">
        {node.thumbnailUrl ? (
          <AppImage
            accessibilityLabel={t('nodes:items.photoOf', { title: node.title })}
            cachePolicy="disk"
            className="rounded-md bg-secondary"
            contentFit="cover"
            recyclingKey={node.id}
            source={{ uri: node.thumbnailUrl, cacheKey: thumbnailCacheKey(node.thumbnailUrl) }}
            style={{ width: THUMBNAIL_SIZE, height: THUMBNAIL_SIZE }}
            transition={150}
          />
        ) : (
          <View className="h-13 w-13 items-center justify-center rounded-md bg-secondary">
            <Icon3D name={itemIconOf(node)} size={40} />
          </View>
        )}
        <View className="min-w-0 flex-1">
          <HighlightedText
            className="font-sans-bold text-base leading-5.25 text-foreground"
            highlight={highlight}
            numberOfLines={2}
            text={node.title}
          />
          {location ? (
            <View className="mt-1 flex-row items-center gap-1.5">
              <Icon3D name="localizacao" size={18} />
              <Text
                className="min-w-0 flex-1 font-sans-semibold text-footnote text-primary"
                numberOfLines={1}>
                {location}
              </Text>
            </View>
          ) : null}
        </View>
        <AppIcon colorClassName="accent-muted-foreground-3" name="chevron-right" size={16} />
      </Pressable>
    </ContextMenu>
  );
}
