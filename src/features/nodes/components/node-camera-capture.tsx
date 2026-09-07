import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';
import { Spinner } from 'panelui-native/components/spinner';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { withUniwind } from 'uniwind';

import type { LocalNodeImage } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Button } from '@/shared/components/ui/button';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

const StyledCameraView = withUniwind(CameraView);

type NodeCameraCaptureProps = {
  title: string;
  onComplete: (image: LocalNodeImage) => void;
  onSkip: () => void;
};

export function NodeCameraCapture({ title, onComplete, onSkip }: NodeCameraCaptureProps) {
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isFlashEnabled, setIsFlashEnabled] = useState(false);

  async function capturePhoto(): Promise<void> {
    if (!cameraRef.current || !isCameraReady || isCapturing) {
      return;
    }

    setIsCapturing(true);

    try {
      const picture = await cameraRef.current.takePictureAsync({ quality: 0.8 });
      onComplete({
        uri: picture.uri,
        mimeType: picture.format === 'png' ? 'image/png' : 'image/jpeg',
      });
    } catch {
      Alert.alert('Não foi possível tirar a foto', 'Tente novamente em alguns instantes.');
    } finally {
      setIsCapturing(false);
    }
  }

  async function chooseFromLibrary(): Promise<void> {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      const asset = result.assets[0];

      if (asset) {
        onComplete({ uri: asset.uri, mimeType: asset.mimeType });
      }
    }
  }

  async function enableCamera(): Promise<void> {
    if (permission?.canAskAgain !== false) {
      await requestPermission();
      return;
    }

    await Linking.openSettings();
  }

  return (
    <View className="flex-1 gap-4 pb-4">
      <View className="gap-1">
        <Text className="font-sans-extrabold text-[30px] leading-9 text-white">
          Fotografe onde guardou
        </Text>
        <Text className="font-sans text-[15px] leading-6 text-white/65">
          Aponte para a gaveta, caixa ou prateleira.
        </Text>
      </View>

      <View className="relative min-h-0 flex-1 overflow-hidden rounded-[28px] bg-foreground-muted">
        {permission?.granted ? (
          <StyledCameraView
            active
            className="absolute inset-0"
            facing="back"
            flash={isFlashEnabled ? 'on' : 'off'}
            ref={cameraRef}
            onCameraReady={() => setIsCameraReady(true)}
            onMountError={() => setIsCameraReady(false)}
          />
        ) : (
          <View className="flex-1 items-center justify-center gap-4 px-8">
            {!permission ? (
              <Spinner className="border-white/24 border-t-white" />
            ) : (
              <>
                <View className="h-14 w-14 items-center justify-center rounded-full bg-white/15">
                  <AppIcon color={colors.primaryForeground} name="camera" size={25} />
                </View>
                <Text className="text-center font-sans text-sm leading-5 text-white/70">
                  Permita o acesso para fotografar o lugar sem sair do cadastro.
                </Text>
                <Button
                  className="px-5"
                  label={permission.canAskAgain ? 'Ativar câmera' : 'Abrir configurações'}
                  size="md"
                  variant="inverse"
                  onPress={() => void enableCamera()}
                />
              </>
            )}
          </View>
        )}

        <View className="absolute left-6 top-6 h-9 w-9 border-l-2 border-t-2 border-white/80" />
        <View className="absolute right-6 top-6 h-9 w-9 border-r-2 border-t-2 border-white/80" />
        <View className="absolute bottom-6 left-6 h-9 w-9 border-b-2 border-l-2 border-white/80" />
        <View className="absolute bottom-6 right-6 h-9 w-9 border-b-2 border-r-2 border-white/80" />

        {title.trim().length > 0 ? (
          <View className="absolute left-0 right-0 top-5 items-center">
            <View className="max-w-[75%] rounded-full bg-black/60 px-4 py-2">
              <Text className="font-sans-bold text-sm text-white" numberOfLines={1}>
                {title}
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      <View className="flex-row items-center justify-between px-5 py-1">
        <Pressable
          accessibilityLabel={isFlashEnabled ? 'Desligar flash' : 'Ligar flash'}
          accessibilityRole="switch"
          accessibilityState={{
            checked: isFlashEnabled,
            disabled: !permission?.granted || !isCameraReady || isCapturing,
          }}
          className={cn(
            'h-13 w-13 items-center justify-center rounded-full active:opacity-70',
            isFlashEnabled ? 'bg-white' : 'bg-white/15',
            (!permission?.granted || !isCameraReady || isCapturing) && 'opacity-40',
          )}
          disabled={!permission?.granted || !isCameraReady || isCapturing}
          onPress={() => setIsFlashEnabled((enabled) => !enabled)}>
          <AppIcon
            color={isFlashEnabled ? colors.primary : colors.primaryForeground}
            name={isFlashEnabled ? 'flash' : 'flash-off'}
            size={23}
          />
        </Pressable>

        <Pressable
          accessibilityLabel="Tirar foto"
          accessibilityRole="button"
          accessibilityState={{ disabled: !permission?.granted || !isCameraReady || isCapturing }}
          className="h-[76px] w-[76px] items-center justify-center rounded-full border-[3px] border-white active:opacity-75"
          disabled={!permission?.granted || !isCameraReady || isCapturing}
          onPress={() => void capturePhoto()}>
          <View className="h-[60px] w-[60px] items-center justify-center rounded-full bg-white">
            {isCapturing ? <Spinner /> : null}
          </View>
        </Pressable>

        <Pressable
          accessibilityLabel="Escolher foto da galeria"
          accessibilityRole="button"
          className="h-13 w-13 items-center justify-center rounded-full bg-white/15 active:opacity-70"
          onPress={() => void chooseFromLibrary()}>
          <AppIcon color={colors.primaryForeground} name="gallery" size={23} />
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        className="items-center py-1 active:opacity-70"
        onPress={onSkip}>
        <Text className="font-sans-bold text-sm text-white/55">Pular foto</Text>
      </Pressable>
    </View>
  );
}
