import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { PremiumBadge } from '@/features/nodes/components/photos/photo-badges';
import { PHOTO_TILE_HEIGHT } from '@/features/nodes/components/photos/photo-grid-tile';
import { GlyphTile } from '@/shared/components/ui/glyph';

type AddPhotoTileProps = {
  needsPremium: boolean;
  onPress: () => void;
};

export function AddPhotoTile({ needsPremium, onPress }: AddPhotoTileProps) {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <Sortable.Handle mode="fixed-order">
      <Sortable.Touchable
        accessibilityLabel={
          needsPremium ? t('nodes:photos.addPhotoPremium') : t('nodes:photos.addPhoto')
        }
        accessibilityRole="button"
        onTap={onPress}>
        <View
          className="items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-accent-border/40 bg-success-subtle"
          style={{ height: PHOTO_TILE_HEIGHT }}>
          <GlyphTile name="camera" size={54} />
          <Text className="font-sans-bold text-sm text-foreground">
            {t('nodes:photos.addPhoto')}
          </Text>
          {needsPremium ? <PremiumBadge /> : null}
        </View>
      </Sortable.Touchable>
    </Sortable.Handle>
  );
}
