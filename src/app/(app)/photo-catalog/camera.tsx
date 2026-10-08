import type { CameraView } from 'expo-camera';
import { router } from 'expo-router';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { CameraShell } from '@/features/nodes/components/photos/camera-shell';
import { useCameraCapture } from '@/features/nodes/hooks/use-camera-capture';
import { deliverCatalogPhoto } from '@/features/photo-catalog/services/catalog-photo-inbox';
import { pickCatalogPhotoFromGallery } from '@/features/photo-catalog/services/photo-source';
import { ModalScreenProviders } from '@/shared/components/modal-screen-providers';
import { haptics } from '@/shared/lib/haptics';

export default function PhotoCatalogCameraRoute() {
  return (
    <ModalScreenProviders>
      <PhotoCatalogCamera />
    </ModalScreenProviders>
  );
}

function PhotoCatalogCamera() {
  const { t } = useTranslation('catalog');
  const cameraRef = useRef<CameraView>(null);
  const camera = useCameraCapture(cameraRef);

  async function shoot(): Promise<void> {
    const photo = await camera.capture();
    if (photo) {
      haptics.press();
    }
    finish(photo?.uri);
  }

  return (
    <CameraShell
      busy={camera.capturing}
      camera={camera}
      cameraRef={cameraRef}
      hint={t('cameraHint')}
      onClose={() => router.back()}
      onGallery={() => void openGallery()}
      onShoot={() => void shoot()}
    />
  );
}

function finish(photoUri: string | undefined): void {
  if (photoUri) {
    deliverCatalogPhoto(photoUri);
    router.back();
  }
}

async function openGallery(): Promise<void> {
  finish(await pickCatalogPhotoFromGallery());
}
