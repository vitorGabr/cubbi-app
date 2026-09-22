import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Sortable from 'react-native-sortables';

import { CoverBadge, RemoveBadge } from '@/features/nodes/components/photos/photo-badges';
import { PhotoImage } from '@/features/nodes/components/photos/photo-image';
import type { DraftPhoto } from '@/features/nodes/services/photo-draft';
import { cn } from '@/shared/lib/cn';

export const PHOTO_TILE_HEIGHT = 150;

type PhotoGridTileProps = {
  photo: DraftPhoto;
  isCover: boolean;
  onMakeCover: (key: string) => void;
  onRemove: (key: string) => void;
};

export function PhotoGridTile({ photo, isCover, onMakeCover, onRemove }: PhotoGridTileProps) {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <Sortable.Handle>
      <View style={{ height: PHOTO_TILE_HEIGHT }}>
        <Sortable.Touchable
          accessibilityHint={t('nodes:photos.dragHint')}
          accessibilityLabel={isCover ? t('nodes:photos.coverPhoto') : t('nodes:photos.setAsCover')}
          accessibilityRole="button"
          style={{ flex: 1 }}
          onTap={() => onMakeCover(photo.key)}>
          <View
            className={cn(
              'flex-1 overflow-hidden rounded-2xl bg-secondary',
              isCover && 'border-2 border-primary',
            )}>
            <PhotoImage className="h-full w-full" photo={photo} />
          </View>
        </Sortable.Touchable>
        {isCover ? <CoverBadge /> : null}
        <Sortable.Touchable
          accessibilityLabel={t('nodes:photos.removePhoto')}
          accessibilityRole="button"
          style={{ position: 'absolute', top: 8, right: 8 }}
          onTap={() => onRemove(photo.key)}>
          <RemoveBadge />
        </Sortable.Touchable>
      </View>
    </Sortable.Handle>
  );
}
