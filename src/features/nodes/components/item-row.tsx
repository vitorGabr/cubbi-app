import type { Href } from 'expo-router';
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
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { Spinner } from '@/shared/components/ui/spinner';
import { cn } from '@/shared/lib/cn';
import { formatShortRelativeDate } from '@/shared/lib/date';

type ItemRowVariant = 'card' | 'plain';

type ItemRowProps = {
  node: NodeListItem;
  variant?: ItemRowVariant;
  subtitle?: string;
  showDate?: boolean;
  href: Href;
  menu?: NodeMenu;
  deleting?: boolean;
};

const THUMBNAIL_SIZE = 48;
const ICON_SIZE = 34;

const variantClasses: Record<ItemRowVariant, string> = {
  card: 'px-4 active:bg-secondary',
  plain: 'rounded-lg px-2 active:bg-secondary',
};

export function ItemRow({
  node,
  variant = 'card',
  subtitle,
  showDate = true,
  href,
  menu,
  deleting = false,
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
          'min-h-16 flex-row items-center gap-3.5 py-2',
          variantClasses[variant],
          deleting && 'opacity-40',
        )}
        disabled={deleting}>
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
          <Text
            className="font-sans-medium text-subhead leading-5 text-foreground"
            numberOfLines={1}>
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
        {deleting ? (
          <Spinner size="sm" />
        ) : (
          <>
            {showDate ? (
              <Text className="font-sans text-xs text-muted-foreground">
                {formatShortRelativeDate(node.updatedAt)}
              </Text>
            ) : null}
            {variant === 'card' ? (
              <AppIcon colorClassName="accent-muted-foreground-3" name="chevron-right" size={16} />
            ) : null}
          </>
        )}
      </Pressable>
    </ContextMenu>
  );
}
