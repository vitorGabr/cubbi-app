import type { CameraView } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { CameraPhotoStrip } from '@/features/nodes/components/photos/camera-photo-strip';
import { CameraShell } from '@/features/nodes/components/photos/camera-shell';
import { MissingPhotoSession } from '@/features/nodes/components/photos/missing-photo-session';
import { useCameraCapture } from '@/features/nodes/hooks/use-camera-capture';
import { parsePhotoFlowMode, usePhotoFlow } from '@/features/nodes/hooks/use-photo-flow';
import { removePhoto } from '@/features/nodes/services/photo-draft';
import { pickPhotosFromGallery } from '@/features/nodes/services/photo-gallery';
import { ModalScreenProviders } from '@/shared/components/modal-screen-providers';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Spinner } from '@/shared/components/ui/spinner';
import { haptics } from '@/shared/lib/haptics';

export default function PhotoCameraRoute() {
  return (
    <ModalScreenProviders>
      <PhotoCamera />
    </ModalScreenProviders>
  );
}

function PhotoCamera() {
  const { t } = useTranslation(['nodes', 'common']);
  const params = useLocalSearchParams<{ session?: string; mode?: string; reorder?: string }>();
  const flow = usePhotoFlow(params.session, parsePhotoFlowMode(params.mode));
  const cameraRef = useRef<CameraView>(null);
  const camera = useCameraCapture(cameraRef);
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
    <CameraShell
      busy={busy}
      camera={camera}
      cameraRef={cameraRef}
      hint={
        flow.isSaving
          ? flow.savingLabel
          : gate.isPremium
            ? t('nodes:photos.camera.hintPremium')
            : t('nodes:photos.camera.hint')
      }
      overlay={
        gate.isPremium ? (
          <View
            className="absolute right-3.5 top-14 rounded-xl bg-black/45 px-3 py-1.75"
            pointerEvents="none">
            <Text className="font-sans-bold text-xs text-white">
              {`${photos.length} / ${gate.imagesPerNode}`}
            </Text>
          </View>
        ) : undefined
      }
      strip={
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
      }
      trailing={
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
      }
      onClose={flow.requestClose}
      onGallery={() => void openGallery()}
      onShoot={() => void shoot()}
    />
  );
}
