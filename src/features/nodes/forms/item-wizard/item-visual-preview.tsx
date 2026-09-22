import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { ItemIconName } from '@/features/nodes/services/item-icon';
import type { LocalNodeImage } from '@/features/nodes/types/node.types';
import { AppImage } from '@/shared/components/ui/app-image';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { cn } from '@/shared/lib/cn';

type ItemVisualPreviewProps = {
  icon: ItemIconName;
  photo: LocalNodeImage | null;
  size: number;
  className?: string;
};

/** Miniatura do item em cadastro: a foto, se houver, senão o ícone escolhido. */
export function ItemVisualPreview({ icon, photo, size, className }: ItemVisualPreviewProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const radius = Math.round(size * 0.29);
  if (photo) {
    return (
      <AppImage
        accessibilityLabel={t('nodes:photos.itemPhoto')}
        className={cn('bg-secondary', className)}
        contentFit="cover"
        source={photo.uri}
        style={{ width: size, height: size, borderRadius: radius }}
      />
    );
  }
  return (
    <View
      className={cn('items-center justify-center bg-accent', className)}
      style={{ width: size, height: size, borderRadius: radius }}>
      <Icon3D name={icon} size={Math.round(size * 0.75)} />
    </View>
  );
}
