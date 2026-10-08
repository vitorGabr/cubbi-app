import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

import { t } from '@/shared/i18n/translate';

export async function pickCatalogPhotoFromGallery(): Promise<string | undefined> {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });

    return result.canceled ? undefined : result.assets[0]?.uri;
  } catch {
    Alert.alert(
      t('nodes:photos.galleryUnavailableTitle'),
      t('nodes:photos.galleryUnavailableBody'),
    );
    return undefined;
  }
}
