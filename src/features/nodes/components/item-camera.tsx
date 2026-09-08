import { CameraView, type CameraType } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, View } from 'react-native';

import type { LocalNodeImage } from '@/features/nodes/types/node.types';
import { AppImage } from '@/shared/components/ui/app-image';
import { Button } from '@/shared/components/ui/button';
import { IconButton } from '@/shared/components/ui/icon-button';
import { Spinner } from '@/shared/components/ui/spinner';
import { Text } from '@/shared/components/ui/text';
import { colors } from '@/shared/design/theme';

type ItemCameraProps = {
  onClose: () => void;
  onCapture: (image: LocalNodeImage) => void;
  onOpenLibrary: () => void;
};

export function ItemCamera({ onClose, onCapture, onOpenLibrary }: ItemCameraProps) {
  const camera = useRef<CameraView>(null);
  const capturing = useRef(false);
  const mounted = useRef(true);
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [facing, setFacing] = useState<CameraType>('back');
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [photo, setPhoto] = useState<LocalNodeImage>();
  const [error, setError] = useState<string>();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    mounted.current = true;
    const subscription = AppState.addEventListener('change', (state) => {
      setActive(state === 'active');
      setReady(false);
    });
    return () => {
      mounted.current = false;
      subscription.remove();
    };
  }, []);

  async function takePhoto(): Promise<void> {
    if (!camera.current || !ready || capturing.current) return;
    capturing.current = true;
    setPending(true);
    setError(undefined);
    try {
      const picture = await camera.current.takePictureAsync({ quality: 0.8 });
      if (mounted.current) setPhoto({ uri: picture.uri, mimeType: 'image/jpeg' });
    } catch {
      if (mounted.current) setError('Não foi possível tirar a foto. Tente novamente.');
    } finally {
      capturing.current = false;
      if (mounted.current) setPending(false);
    }
  }

  return (
    <View className="flex-1">
      {photo ? (
        <AppImage
          accessibilityLabel="Prévia da foto do item"
          source={photo.uri}
          contentFit="cover"
          className="absolute inset-0"
        />
      ) : active ? (
        <CameraView
          key={facing}
          ref={camera}
          facing={facing}
          mode="picture"
          style={{ flex: 1 }}
          onCameraReady={() => setReady(true)}
          onMountError={() => {
            setReady(false);
            setError('Não foi possível abrir a câmera. Você pode escolher uma foto da galeria.');
          }}
        />
      ) : null}
      {!photo && !ready && !error ? (
        <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
          <Spinner color={colors.primaryForeground} size="lg" />
        </View>
      ) : null}
      {error ? (
        <View className="absolute inset-x-5 top-5 rounded-xl bg-foreground/80 p-4">
          <Text className="text-center text-primary-foreground" accessibilityLiveRegion="polite">
            {error}
          </Text>
        </View>
      ) : null}
      {menuOpen && !photo ? (
        <View className="absolute bottom-28 right-5 gap-2 rounded-2xl bg-card p-3">
          <Button
            label="Alternar câmera"
            icon="refresh"
            variant="ghost"
            size="sm"
            onPress={() => {
              setReady(false);
              setError(undefined);
              setFacing((current) => (current === 'back' ? 'front' : 'back'));
              setMenuOpen(false);
            }}
          />
          <Button
            label="Escolher da galeria"
            icon="gallery"
            variant="ghost"
            size="sm"
            onPress={() => {
              setMenuOpen(false);
              void onOpenLibrary();
            }}
          />
        </View>
      ) : null}
      <View className="absolute inset-x-0 bottom-0 flex-row items-center justify-between bg-foreground/30 px-6 pb-5 pt-4">
        <IconButton
          accessibilityLabel={photo ? 'Tirar outra foto' : 'Fechar câmera'}
          icon="back"
          variant="camera"
          size="lg"
          color={colors.primaryForeground}
          onPress={() => {
            if (photo) {
              setPhoto(undefined);
              setReady(false);
            } else onClose();
          }}
        />
        {photo ? (
          <Button label="Usar foto" variant="inverse" onPress={() => onCapture(photo)} />
        ) : (
          <Pressable
            accessibilityLabel="Tirar foto"
            accessibilityRole="button"
            accessibilityState={{ disabled: !ready || pending, busy: pending }}
            disabled={!ready || pending}
            className="h-20 w-20 items-center justify-center rounded-full border-4 border-primary-foreground/40 bg-foreground/30 p-1 active:opacity-70 disabled:opacity-50"
            onPress={() => void takePhoto()}>
            <View className="h-full w-full items-center justify-center rounded-full bg-primary-foreground">
              {pending ? <Spinner color={colors.foreground} /> : null}
            </View>
          </Pressable>
        )}
        <IconButton
          accessibilityLabel="Opções da câmera"
          accessibilityState={{ expanded: menuOpen }}
          icon="more"
          variant="camera"
          size="lg"
          color={colors.primaryForeground}
          disabled={pending || !!photo}
          onPress={() => setMenuOpen((current) => !current)}
        />
      </View>
    </View>
  );
}
