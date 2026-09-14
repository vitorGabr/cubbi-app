import { Text, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { PremiumBadge } from '@/features/nodes/components/photos/photo-badges';
import { PHOTO_TILE_HEIGHT } from '@/features/nodes/components/photos/photo-grid-tile';
import { Icon3D } from '@/shared/components/ui/icon-3d';

type AddPhotoTileProps = {
  needsPremium: boolean;
  onPress: () => void;
};

export function AddPhotoTile({ needsPremium, onPress }: AddPhotoTileProps) {
  return (
    <Sortable.Handle mode="fixed-order">
      <Sortable.Touchable
        accessibilityLabel={needsPremium ? 'Adicionar foto, recurso Premium' : 'Adicionar foto'}
        accessibilityRole="button"
        onTap={onPress}>
        <View
          className="items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-accent-border/40 bg-success-subtle"
          style={{ height: PHOTO_TILE_HEIGHT }}>
          <Icon3D name="camera" size={54} />
          <Text className="font-sans-bold text-[14px] text-foreground">Adicionar foto</Text>
          {needsPremium ? <PremiumBadge /> : null}
        </View>
      </Sortable.Touchable>
    </Sortable.Handle>
  );
}
