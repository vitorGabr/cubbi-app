import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import {
  environmentArtOf,
  environmentIconOf,
  itemCountLabel,
} from '@/features/nodes/services/environment';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import { thumbnailCacheKey } from '@/features/nodes/services/node-thumbnail';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { AppImage } from '@/shared/components/ui/app-image';
import { EnvironmentArt } from '@/shared/components/ui/art';
import { Glyph } from '@/shared/components/ui/glyph';

export const NODE_PREVIEW_SIZE = { width: 300, height: 300 };

const PREVIEW_GLYPH_SIZE = 72;
const PREVIEW_GLYPH_STROKE = 1.2;
const PREVIEW_ART = { width: 240, height: 136 };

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
    <View className="items-center justify-center gap-4 bg-placeholder" style={NODE_PREVIEW_SIZE}>
      <Glyph name={itemIconOf(node)} size={PREVIEW_GLYPH_SIZE} strokeWidth={PREVIEW_GLYPH_STROKE} />
      <Text
        className="px-6 text-center font-sans-semibold text-base text-foreground"
        numberOfLines={2}>
        {node.title}
      </Text>
    </View>
  );
}

export function EnvironmentPreview({ node }: NodePreviewProps) {
  const art = environmentArtOf(node);

  return (
    <View className="items-center justify-center bg-card" style={NODE_PREVIEW_SIZE}>
      {art ? (
        <EnvironmentArt height={PREVIEW_ART.height} name={art} width={PREVIEW_ART.width} />
      ) : (
        <Glyph
          name={environmentIconOf(node)}
          size={PREVIEW_GLYPH_SIZE}
          strokeWidth={PREVIEW_GLYPH_STROKE}
        />
      )}
      <Text
        className="mt-4 px-6 text-center font-sans-semibold text-base text-foreground"
        numberOfLines={2}>
        {node.title}
      </Text>
      <Text className="mt-0.5 font-sans text-sm text-muted-foreground">
        {itemCountLabel(node.childrenCount)}
      </Text>
    </View>
  );
}
