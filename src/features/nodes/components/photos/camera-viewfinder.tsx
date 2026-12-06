import { CameraView } from 'expo-camera';
import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, Text, View } from 'react-native';

import type { CameraCapture } from '@/features/nodes/hooks/use-camera-capture';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Spinner } from '@/shared/components/ui/spinner';

type CameraViewfinderProps = {
  camera: CameraCapture;
  cameraRef: RefObject<CameraView | null>;
};

export function CameraViewfinder({ camera, cameraRef }: CameraViewfinderProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const { permission } = camera;

  if (permission && !permission.granted) {
    return (
      <View className="flex-1 items-center justify-center gap-4 px-8">
        <View className="size-22 items-center justify-center rounded-full bg-white/15">
          <AppIcon color="#FFFFFF" name="camera" size={40} strokeWidth={1.4} />
        </View>
        <Text className="text-center font-sans-semibold text-subhead leading-5.5 text-white/90">
          {t('nodes:photos.camera.permissionText')}
        </Text>
        <Pressable
          accessibilityRole="button"
          className="h-11 items-center justify-center rounded-md bg-white px-5 active:opacity-80"
          onPress={() =>
            permission.canAskAgain
              ? void camera.requestPermission()
              : void Linking.openSettings().catch(() => undefined)
          }>
          <Text className="font-sans-bold text-subhead text-camera-ink">
            {permission.canAskAgain
              ? t('nodes:photos.camera.allow')
              : t('nodes:photos.camera.openSettings')}
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <>
      {camera.active && permission?.granted ? (
        <CameraView
          key={camera.facing}
          ref={cameraRef}
          facing={camera.facing}
          flash={camera.flash}
          mode="picture"
          style={{ flex: 1 }}
          onCameraReady={() => camera.setReady(true)}
          onMountError={() => {
            camera.setReady(false);
            camera.setError(t('nodes:photos.camera.openFailed'));
          }}
        />
      ) : null}
      {!camera.ready && !camera.error ? (
        <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
          <Spinner color="#FFFFFF" size="lg" />
        </View>
      ) : null}
      {camera.error ? (
        <View className="absolute inset-x-5 bottom-5 rounded-xl bg-black/70 p-4">
          <Text accessibilityLiveRegion="polite" className="text-center font-sans text-white">
            {camera.error}
          </Text>
        </View>
      ) : null}
    </>
  );
}
