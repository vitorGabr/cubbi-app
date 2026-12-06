import type { Href } from 'expo-router';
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
import { Spinner } from '@/shared/components/ui/spinner';
import { cn } from '@/shared/lib/cn';
import { formatShortRelativeDate } from '@/shared/lib/date';

type ItemRowProps = {
  node: NodeListItem;
  subtitle?: string;
  showDate?: boolean;
  href: Href;
  menu?: NodeMenu;
  deleting?: boolean;
  inset?: boolean;
};

const THUMBNAIL_SIZE = 48;

export function ItemRow({
  node,
  subtitle,
  showDate = true,
  href,
  menu,
  deleting = false,
  inset = true,
}: ItemRowProps) {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <ContextMenu
      href={href}
      menu={menu}
      preview={<ItemPreview node={node} />}
      previewSize={NODE_PREVIEW_SIZE}>
      <Pressable
        accessibilityLabel={t('nodes:items.open', { title: node.title })}
        accessibilityRole="button"
        accessibilityState={{ busy: deleting, disabled: deleting }}
        className={cn(
          'min-h-16 flex-row items-center gap-3.5 py-2 active:opacity-70',
          inset && 'px-4',
          deleting && 'opacity-40',
        )}
        disabled={deleting}>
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
          <Text className="font-sans-medium text-subhead text-foreground" numberOfLines={1}>
            {node.title}
          </Text>
          {subtitle ? (
            <Text className="font-sans text-footnote text-muted-foreground" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {deleting ? (
          <Spinner size="sm" />
        ) : showDate ? (
          <Text className="font-sans text-xs text-muted-foreground">
            {formatShortRelativeDate(node.updatedAt)}
          </Text>
        ) : null}
      </Pressable>
    </ContextMenu>
  );
}
