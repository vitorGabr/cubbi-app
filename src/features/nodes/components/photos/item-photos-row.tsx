import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { usePhotoGate } from '@/features/nodes/hooks/use-photo-gate';
import { openItemPhotos } from '@/features/nodes/services/open-item-photos';
import type { Node, NodeImage } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { Card } from '@/shared/components/ui/card';
import { GlyphTile } from '@/shared/components/ui/glyph';

type ItemPhotosRowProps = {
  node: Node;
  images: NodeImage[];
};

/** Atalho da edição para "Fotos do item", onde capa, ordem e fotos novas são salvas. */
export function ItemPhotosRow({ node, images }: ItemPhotosRowProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const gate = usePhotoGate();
  const cover = images[0];
  const summary =
    images.length === 0
      ? t('nodes:photos.noPhotosYet')
      : gate.isPremium
        ? t('nodes:photos.countOfMax', { current: images.length, max: gate.imagesPerNode })
        : t('nodes:photos.count', { count: images.length });

  return (
    <Card
      accessibilityLabel={t('nodes:photos.itemPhotosLabel', { summary })}
      className="flex-row items-center gap-3 px-3.5 py-3"
      variant="outlined"
      onPress={() => openItemPhotos('manage', node, images)}>
      {cover ? (
        <AppImage
          cachePolicy="disk"
          className="h-12 w-12 rounded-md bg-secondary"
          contentFit="cover"
          recyclingKey={cover.id}
          source={{ uri: cover.url, cacheKey: `image-${cover.id}` }}
        />
      ) : (
        <View className="h-12 w-12 items-center justify-center rounded-md bg-success-subtle">
          <GlyphTile name="camera" size={34} />
        </View>
      )}
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-subhead text-foreground">
          {t('nodes:photos.itemPhotos')}
        </Text>
        <Text className="mt-0.5 font-sans text-footnote text-muted-foreground" numberOfLines={1}>
          {summary}
        </Text>
      </View>
      <AppIcon colorClassName="accent-muted-foreground-3" name="chevron-right" size={16} />
    </Card>
  );
}
