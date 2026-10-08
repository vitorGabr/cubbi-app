import type { CameraView } from 'expo-camera';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CameraRoundButton } from '@/features/nodes/components/photos/camera-round-button';
import { CameraViewfinder } from '@/features/nodes/components/photos/camera-viewfinder';
import { useCameraCapture } from '@/features/nodes/hooks/use-camera-capture';
import { deliverCatalogPhoto } from '@/features/photo-catalog/services/catalog-photo-inbox';
import { pickCatalogPhotoFromGallery } from '@/features/photo-catalog/services/photo-source';
import { ModalScreenProviders } from '@/shared/components/modal-screen-providers';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { Spinner } from '@/shared/components/ui/spinner';
import { haptics } from '@/shared/lib/haptics';

export default function PhotoCatalogCameraRoute() {
  return (
    <ModalScreenProviders>
      <PhotoCatalogCamera />
    </ModalScreenProviders>
  );
}

function PhotoCatalogCamera() {
  const { t } = useTranslation(['catalog', 'nodes']);
  const cameraRef = useRef<CameraView>(null);
  const camera = useCameraCapture(cameraRef);
  const insets = useSafeAreaInsets();

  async function shoot(): Promise<void> {
    const photo = await camera.capture();
    if (photo) {
      haptics.press();
    }
    finish(photo?.uri);
  }

  return (
    <View
      className="flex-1 bg-camera-background"
      style={{ paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 12) }}>
      <StatusBar style="light" />
      <View className="flex-row items-center justify-between px-5 pt-3">
        <CameraRoundButton
          accessibilityLabel={t('nodes:photos.camera.close')}
          icon="close"
          onPress={() => router.back()}
        />
        <View className="flex-row gap-2">
          <Pressable
            accessibilityLabel={t('nodes:photos.camera.flash', { label: camera.flashLabel })}
            accessibilityRole="button"
            className="h-8.5 flex-row items-center gap-1.5 rounded-full bg-white/15 px-3.5 active:bg-white/25"
            onPress={camera.cycleFlash}>
            <AppIcon
              color="#FFFFFF"
              name={camera.flash === 'off' ? 'flash-off' : 'flash'}
              size={16}
            />
            <Text className="font-sans-bold text-footnote text-white">{camera.flashLabel}</Text>
          </Pressable>
          <CameraRoundButton
            accessibilityLabel={t('nodes:photos.camera.flip')}
            icon="flip-camera"
            size="sm"
            onPress={camera.flip}
          />
        </View>
      </View>

      <View className="mx-3 mt-4 flex-1 overflow-hidden rounded-sheet bg-camera-surface">
        <CameraViewfinder camera={camera} cameraRef={cameraRef} />
        <View className="absolute inset-x-0 top-4 items-center" pointerEvents="none">
          <View className="rounded-xl bg-black/45 px-3.5 py-1.75">
            <Text className="font-sans-semibold text-xs text-white/90">
              {t('catalog:cameraHint')}
            </Text>
          </View>
        </View>
      </View>

      <View className="flex-row items-center justify-between px-6.5 pt-4.5">
        <Pressable
          accessibilityLabel={t('nodes:photos.camera.gallery')}
          accessibilityRole="button"
          className="h-13 w-13 items-center justify-center rounded-lg bg-white/15 active:bg-white/25"
          disabled={camera.capturing}
          onPress={() => void openGallery()}>
          <Icon3D name="galeria-de-imagens" size={32} />
        </Pressable>
        <Pressable
          accessibilityLabel={t('nodes:photos.camera.shoot')}
          accessibilityRole="button"
          accessibilityState={{ disabled: !camera.ready, busy: camera.capturing }}
          className="h-19 w-19 items-center justify-center rounded-full border-4 border-white active:opacity-70 disabled:opacity-50"
          disabled={!camera.ready || camera.capturing}
          onPress={() => void shoot()}>
          <View className="h-15 w-15 items-center justify-center rounded-full bg-white">
            {camera.capturing ? <Spinner color="#111827" /> : null}
          </View>
        </Pressable>
        <View className="h-13 w-13" />
      </View>
    </View>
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
