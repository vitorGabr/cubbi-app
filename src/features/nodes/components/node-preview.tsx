import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import {
  environmentIconOf,
  environmentTintOf,
  itemCountLabel,
} from '@/features/nodes/services/environment';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import { thumbnailCacheKey } from '@/features/nodes/services/node-thumbnail';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { AppImage } from '@/shared/components/ui/app-image';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { tintBackgroundClass } from '@/shared/design/tints';
import { cn } from '@/shared/lib/cn';

export const NODE_PREVIEW_SIZE = { width: 300, height: 300 };

type NodePreviewProps = {
  node: NodeListItem;
};

export function ItemPreview({ node }: NodePreviewProps) {
  const { t } = useTranslation(['nodes', 'common']);
  if (node.thumbnailUrl) {
    return (
      <AppImage
        accessibilityLabel={t('nodes:items.photoOf', { title: node.title })}
        cachePolicy="disk"
        className="bg-secondary"
        contentFit="cover"
        source={{ uri: node.thumbnailUrl, cacheKey: thumbnailCacheKey(node.thumbnailUrl) }}
        style={NODE_PREVIEW_SIZE}
      />
    );
  }

  return (
    <View className="items-center justify-center bg-card" style={NODE_PREVIEW_SIZE}>
      <GlyphTile name={itemIconOf(node)} size={180} />
      <Text
        className="mt-3 px-6 text-center font-sans-bold text-base text-foreground"
        numberOfLines={2}>
        {node.title}
      </Text>
    </View>
  );
}

export function EnvironmentPreview({ node }: NodePreviewProps) {
  return (
    <View
      className={cn('items-center justify-center', tintBackgroundClass[environmentTintOf(node)])}
      style={NODE_PREVIEW_SIZE}>
      <GlyphTile name={environmentIconOf(node)} size={160} />
      <Text
        className="mt-3 px-6 text-center font-sans-bold text-base text-foreground"
        numberOfLines={2}>
        {node.title}
      </Text>
      <Text className="mt-0.5 font-sans text-sm text-muted-foreground">
        {itemCountLabel(node.childrenCount)}
      </Text>
    </View>
  );
}
