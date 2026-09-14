import { CameraView, type CameraType, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MissingPhotoSession } from '@/features/nodes/components/photos/missing-photo-session';
import {
  CoverBadge,
  PremiumBadge,
  RemoveBadge,
} from '@/features/nodes/components/photos/photo-badges';
import { PhotoImage } from '@/features/nodes/components/photos/photo-image';
import { parsePhotoFlowMode, usePhotoFlow } from '@/features/nodes/hooks/use-photo-flow';
import { type DraftPhoto, removePhoto } from '@/features/nodes/services/photo-draft';
import { pickPhotosFromGallery } from '@/features/nodes/services/photo-gallery';
import type { LocalNodeImage } from '@/features/nodes/types/node.types';
import { ModalScreenProviders } from '@/shared/components/modal-screen-providers';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { Spinner } from '@/shared/components/ui/spinner';
import { cn } from '@/shared/lib/cn';

type FlashSetting = 'auto' | 'on' | 'off';

const nextFlash: Record<FlashSetting, FlashSetting> = { auto: 'on', on: 'off', off: 'auto' };
const flashLabels: Record<FlashSetting, string> = { auto: 'Auto', on: 'Ligado', off: 'Desligado' };

export default function PhotoCameraRoute() {
  return (
    <ModalScreenProviders>
      <PhotoCameraScreen />
    </ModalScreenProviders>
  );
}

function PhotoCameraScreen() {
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
      className="flex-1 bg-[#0B0F0E]"
      style={{ paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 12) }}>
      <StatusBar style="light" />
      <View className="flex-row items-center justify-between px-5 pt-3">
        <DarkRoundButton
          accessibilityLabel="Fechar câmera"
          icon="close"
          onPress={flow.requestClose}
        />
        <View className="flex-row gap-2">
          <Pressable
            accessibilityLabel={`Flash: ${flashLabels[camera.flash]}`}
            accessibilityRole="button"
            className="h-[34px] flex-row items-center gap-1.5 rounded-full bg-white/15 px-3.5 active:bg-white/25"
            onPress={camera.cycleFlash}>
            <AppIcon
              color="#FFFFFF"
              name={camera.flash === 'off' ? 'flash-off' : 'flash'}
              size={15}
            />
            <Text className="font-sans-bold text-[13px] text-white">
              {flashLabels[camera.flash]}
            </Text>
          </Pressable>
          <DarkRoundButton
            accessibilityLabel="Alternar câmera"
            icon="flip-camera"
            size="sm"
            onPress={camera.flip}
          />
        </View>
      </View>

      <View className="mx-3 mt-4 flex-1 overflow-hidden rounded-[28px] bg-[#141B19]">
        <Viewfinder camera={camera} cameraRef={cameraRef} />
        <View className="absolute inset-x-0 top-4 items-center" pointerEvents="none">
          <View className="rounded-xl bg-black/45 px-3.5 py-[7px]">
            <Text className="font-sans-semibold text-[12px] text-white/90">
              {flow.isSaving
                ? flow.savingLabel
                : gate.isPremium
                  ? 'Tire quantas fotos quiser do item'
                  : 'Tire uma foto do item'}
            </Text>
          </View>
        </View>
        {gate.isPremium ? (
          <View
            className="absolute right-3.5 top-14 rounded-xl bg-black/45 px-3 py-[7px]"
            pointerEvents="none">
            <Text className="font-sans-bold text-[12px] text-white">
              {`${photos.length} / ${gate.imagesPerNode}`}
            </Text>
          </View>
        ) : null}
      </View>

      <PhotoStrip
        canAdd={!(gate.isPremium && photos.length >= gate.imagesPerNode)}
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

      <View className="flex-row items-center justify-between px-[26px] pt-[18px]">
        <Pressable
          accessibilityLabel="Escolher da galeria"
          accessibilityRole="button"
          className="h-[52px] w-[52px] items-center justify-center rounded-lg bg-white/15 active:bg-white/25"
          disabled={busy}
          onPress={() => void openGallery()}>
          <Icon3D name="galeria-de-imagens" size={32} />
        </Pressable>
        <Pressable
          accessibilityLabel="Tirar foto"
          accessibilityRole="button"
          accessibilityState={{ disabled: !camera.ready || busy, busy: camera.capturing }}
          className="h-[76px] w-[76px] items-center justify-center rounded-full border-4 border-white active:opacity-70 disabled:opacity-50"
          disabled={!camera.ready || busy}
          onPress={() => void shoot()}>
          <View className="h-[60px] w-[60px] items-center justify-center rounded-full bg-white">
            {camera.capturing ? <Spinner color="#111827" /> : null}
          </View>
        </Pressable>
        <Pressable
          accessibilityLabel={
            flow.isSaving
              ? flow.savingLabel
              : `Usar ${photos.length} ${photos.length === 1 ? 'foto' : 'fotos'}`
          }
          accessibilityRole="button"
          accessibilityState={{ busy: flow.isSaving }}
          className="h-[52px] w-[52px] items-center justify-center rounded-lg bg-primary active:bg-primary-strong disabled:opacity-50"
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

function useCameraCapture(cameraRef: RefObject<CameraView | null>) {
  const capturingRef = useRef(false);
  const askedRef = useRef(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<FlashSetting>('auto');
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setActive(state === 'active');
      setReady(false);
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain && !askedRef.current) {
      askedRef.current = true;
      void requestPermission();
    }
  }, [permission, requestPermission]);

  async function capture(): Promise<LocalNodeImage | undefined> {
    if (!cameraRef.current || !ready || capturingRef.current) {
      return undefined;
    }
    capturingRef.current = true;
    setCapturing(true);
    setError(undefined);
    try {
      const picture = await cameraRef.current.takePictureAsync({ quality: 0.8 });
      return { uri: picture.uri, mimeType: 'image/jpeg' };
    } catch {
      setError('Não foi possível tirar a foto. Tente novamente.');
      return undefined;
    } finally {
      capturingRef.current = false;
      setCapturing(false);
    }
  }

  return {
    active,
    capture,
    capturing,
    error,
    facing,
    flash,
    permission,
    ready,
    requestPermission,
    setError,
    setReady,
    cycleFlash: () => setFlash((current) => nextFlash[current]),
    flip: () => {
      setReady(false);
      setError(undefined);
      setFacing((current) => (current === 'back' ? 'front' : 'back'));
    },
  };
}

type CameraCapture = ReturnType<typeof useCameraCapture>;

type ViewfinderProps = {
  camera: CameraCapture;
  cameraRef: RefObject<CameraView | null>;
};

function Viewfinder({ camera, cameraRef }: ViewfinderProps) {
  const { permission } = camera;

  if (permission && !permission.granted) {
    return (
      <View className="flex-1 items-center justify-center gap-4 px-8">
        <Icon3D name="camera" size={88} />
        <Text className="text-center font-sans-semibold text-[15px] leading-[22px] text-white/90">
          Autorize a câmera para fotografar o item. Você também pode escolher fotos da galeria.
        </Text>
        <Pressable
          accessibilityRole="button"
          className="h-11 items-center justify-center rounded-md bg-white px-5 active:opacity-80"
          onPress={() =>
            permission.canAskAgain
              ? void camera.requestPermission()
              : void Linking.openSettings().catch(() => undefined)
          }>
          <Text className="font-sans-bold text-[15px] text-[#111827]">
            {permission.canAskAgain ? 'Permitir câmera' : 'Abrir ajustes'}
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
            camera.setError(
              'Não foi possível abrir a câmera. Você pode escolher fotos da galeria.',
            );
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

type PhotoStripProps = {
  photos: DraftPhoto[];
  canAdd: boolean;
  disabled: boolean;
  needsPremium: boolean;
  showReorder: boolean;
  onAdd: () => void;
  onRemove: (key: string) => void;
  onReorder: () => void;
};

function PhotoStrip({
  photos,
  canAdd,
  disabled,
  needsPremium,
  showReorder,
  onAdd,
  onRemove,
  onReorder,
}: PhotoStripProps) {
  return (
    <View className="mx-3 mt-3 rounded-[22px] bg-white/10 px-3 pb-3 pt-3">
      <View className="flex-row items-center justify-between px-1">
        <Text className="font-sans-bold text-[12px] tracking-[0.4px] text-white/70">
          FOTOS DESTE ITEM
        </Text>
        {showReorder ? (
          <Pressable accessibilityRole="button" disabled={disabled} hitSlop={8} onPress={onReorder}>
            <Text className="font-sans-bold text-[12px] text-[#3FD3A9]">Reordenar</Text>
          </Pressable>
        ) : null}
      </View>
      <ScrollView
        horizontal
        contentContainerClassName="items-center gap-2 pr-2 pt-2"
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}>
        {photos.map((photo, index) => (
          <View key={photo.key} className="h-[68px] w-[68px]">
            <View
              className={cn(
                'flex-1 overflow-hidden rounded-lg bg-white/10',
                index === 0 && 'border-2 border-[#3FD3A9]',
              )}>
              <PhotoImage className="h-full w-full" photo={photo} />
            </View>
            {index === 0 ? <CoverBadge size="sm" /> : null}
            <Pressable
              accessibilityLabel="Remover foto"
              accessibilityRole="button"
              className="absolute -right-1.5 -top-1.5"
              disabled={disabled}
              hitSlop={8}
              onPress={() => onRemove(photo.key)}>
              <RemoveBadge size="sm" />
            </Pressable>
          </View>
        ))}
        {canAdd ? (
          <Pressable
            accessibilityLabel={
              needsPremium ? 'Adicionar mais fotos, recurso Premium' : 'Adicionar mais fotos'
            }
            accessibilityRole="button"
            className="h-[68px] w-[68px] items-center justify-center gap-0.5 rounded-lg border-2 border-dashed border-white/35 active:bg-white/10"
            disabled={disabled}
            onPress={onAdd}>
            <AppIcon color="rgba(255,255,255,0.85)" name="add" size={18} strokeWidth={2.5} />
            <Text className="font-sans-bold text-[10px] text-white/80">Mais</Text>
            {needsPremium ? <PremiumBadge /> : null}
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

type DarkRoundButtonProps = {
  accessibilityLabel: string;
  icon: 'close' | 'flip-camera';
  size?: 'sm' | 'md';
  onPress: () => void;
};

function DarkRoundButton({ accessibilityLabel, icon, size = 'md', onPress }: DarkRoundButtonProps) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      className={cn(
        'items-center justify-center rounded-full bg-white/15 active:bg-white/25',
        size === 'sm' ? 'h-[34px] w-[34px]' : 'h-10 w-10',
      )}
      hitSlop={6}
      onPress={onPress}>
      <AppIcon color="#FFFFFF" name={icon} size={size === 'sm' ? 16 : 18} />
    </Pressable>
  );
}
