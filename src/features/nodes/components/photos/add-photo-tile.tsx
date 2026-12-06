import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { PremiumBadge } from '@/features/nodes/components/photos/photo-badges';
import { PHOTO_TILE_HEIGHT } from '@/features/nodes/components/photos/photo-grid-tile';
import { AppIcon } from '@/shared/components/ui/app-icon';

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
          className="items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-placeholder-border bg-placeholder"
          style={{ height: PHOTO_TILE_HEIGHT }}>
          <AppIcon
            colorClassName="accent-muted-foreground"
            name="camera"
            size={30}
            strokeWidth={1.5}
          />
          <Text className="font-sans-semibold text-sm text-foreground">
            {t('nodes:photos.addPhoto')}
          </Text>
          {needsPremium ? <PremiumBadge /> : null}
        </View>
      </Sortable.Touchable>
    </Sortable.Handle>
  );
}
