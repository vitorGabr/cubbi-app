import type { CameraView } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CameraPhotoStrip } from '@/features/nodes/components/photos/camera-photo-strip';
import { CameraRoundButton } from '@/features/nodes/components/photos/camera-round-button';
import { CameraViewfinder } from '@/features/nodes/components/photos/camera-viewfinder';
import { MissingPhotoSession } from '@/features/nodes/components/photos/missing-photo-session';
import { useCameraCapture } from '@/features/nodes/hooks/use-camera-capture';
import { parsePhotoFlowMode, usePhotoFlow } from '@/features/nodes/hooks/use-photo-flow';
import { removePhoto } from '@/features/nodes/services/photo-draft';
import { pickPhotosFromGallery } from '@/features/nodes/services/photo-gallery';
import { ModalScreenProviders } from '@/shared/components/modal-screen-providers';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { Spinner } from '@/shared/components/ui/spinner';
import { haptics } from '@/shared/lib/haptics';

export default function PhotoCameraRoute() {
  return (
    <ModalScreenProviders>
      <PhotoCamera />
    </ModalScreenProviders>
  );
}

/** Separada da rota para que `useSafeAreaInsets` rode dentro do SafeAreaProvider do modal. */
function PhotoCamera() {
  const { t } = useTranslation(['nodes', 'common']);
  const params = useLocalSearchParams<{ session?: string; mode?: string; reorder?: string }>();
  const flow = usePhotoFlow(params.session, parsePhotoFlowMode(params.mode));
  const cameraRef = useRef<CameraView>(null);
  const camera = useCameraCapture(cameraRef);
  const insets = useSafeAreaInsets();
  const session = flow.session;

  if (!session) {
    return <MissingPhotoSession />;
  }

  const { gate, photos } = flow;
  const busy = flow.isSaving || camera.capturing;

  async function shoot(): Promise<void> {
    if (busy || !gate.requestSlot(photos.length)) {
      return;
    }
    const file = await camera.capture();
    if (file) {
      haptics.press();
      flow.addFiles([file]);
    }
  }

  async function openGallery(): Promise<void> {
    if (busy || !gate.requestSlot(photos.length)) {
      return;
    }
    flow.addFiles(await pickPhotosFromGallery(gate.remainingSlots(photos.length)));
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
          onPress={flow.requestClose}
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
              {flow.isSaving
                ? flow.savingLabel
                : gate.isPremium
                  ? t('nodes:photos.camera.hintPremium')
                  : t('nodes:photos.camera.hint')}
            </Text>
          </View>
        </View>
        {gate.isPremium ? (
          <View
            className="absolute right-3.5 top-14 rounded-xl bg-black/45 px-3 py-1.75"
            pointerEvents="none">
            <Text className="font-sans-bold text-xs text-white">
              {`${photos.length} / ${gate.imagesPerNode}`}
            </Text>
          </View>
        ) : null}
      </View>

      <CameraPhotoStrip
        canAdd={gate.canAdd(photos.length)}
        disabled={busy}
        needsPremium={gate.needsPremium(photos.length)}
        photos={photos}
        showReorder={params.reorder !== 'no' && photos.length > 1}
        onAdd={() => void openGallery()}
        onRemove={(key) => flow.setPhotos((current) => removePhoto(current, key))}
        onReorder={() =>
          router.push({
            pathname: '/photos/manage',
            params: { session: session.id, mode: 'draft' },
          })
        }
      />

      <View className="flex-row items-center justify-between px-6.5 pt-4.5">
        <Pressable
          accessibilityLabel={t('nodes:photos.camera.gallery')}
          accessibilityRole="button"
          className="h-13 w-13 items-center justify-center rounded-lg bg-white/15 active:bg-white/25"
          disabled={busy}
          onPress={() => void openGallery()}>
          <Icon3D name="galeria-de-imagens" size={32} />
        </Pressable>
        <Pressable
          accessibilityLabel={t('nodes:photos.camera.shoot')}
          accessibilityRole="button"
          accessibilityState={{ disabled: !camera.ready || busy, busy: camera.capturing }}
          className="h-19 w-19 items-center justify-center rounded-full border-4 border-white active:opacity-70 disabled:opacity-50"
          disabled={!camera.ready || busy}
          onPress={() => void shoot()}>
          <View className="h-15 w-15 items-center justify-center rounded-full bg-white">
            {camera.capturing ? <Spinner color="#111827" /> : null}
          </View>
        </Pressable>
        <Pressable
          accessibilityLabel={
            flow.isSaving
              ? flow.savingLabel
              : t('nodes:photos.camera.use', { count: photos.length })
          }
          accessibilityRole="button"
          accessibilityState={{ busy: flow.isSaving }}
          className="h-13 w-13 items-center justify-center rounded-lg bg-primary active:bg-primary-strong disabled:opacity-50"
          disabled={busy || (photos.length === 0 && !flow.hasChanges)}
          onPress={() => void flow.confirm()}>
          {flow.isSaving ? (
            <Spinner color="#FFFFFF" size="sm" />
          ) : (
            <AppIcon color="#FFFFFF" name="check" size={22} strokeWidth={3} />
          )}
        </Pressable>
      </View>
    </View>
  );
}
