import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

import type { LocalNodeImage } from '@/features/nodes/types/node.types';
import { t } from '@/shared/i18n/translate';

/** Abre a galeria já limitada às vagas que sobram no item. */
export async function pickPhotosFromGallery(remainingSlots: number): Promise<LocalNodeImage[]> {
  if (remainingSlots <= 0) {
    return [];
  }

  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: remainingSlots > 1,
      selectionLimit: remainingSlots,
      orderedSelection: true,
      quality: 0.8,
    });

    return result.canceled ? [] : result.assets.map((asset) => ({ uri: asset.uri }));
  } catch {
    Alert.alert(
      t('nodes:photos.galleryUnavailableTitle'),
      t('nodes:photos.galleryUnavailableBody'),
    );
    return [];
  }
}
