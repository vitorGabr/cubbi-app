import { useCameraPermissions } from 'expo-camera';
import { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Keyboard, Linking, Pressable, Text, View } from 'react-native';

import { MediaPanel } from '@/shared/components/ui/media-panel';
import { ItemCamera } from '@/features/nodes/components/item-camera';
import type { LocalNodeImage } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { colors } from '@/shared/design/theme';

type ItemPhotoBoxProps = {
  value?: { uri: string } | null;
  onChange: (image: LocalNodeImage | null) => void;
};

const PICKER_OPTIONS = {
  mediaTypes: ['images'],
  allowsEditing: true,
  quality: 0.8,
} satisfies ImagePicker.ImagePickerOptions;

export function ItemPhotoBox({ value, onChange }: ItemPhotoBoxProps) {
  const [cameraVisible, setCameraVisible] = useState(false);
  const [, requestPermission] = useCameraPermissions();

  async function openCamera(): Promise<void> {
    Keyboard.dismiss();
    try {
      const permission = await requestPermission();
      if (!permission.granted) {
        Alert.alert('Permissão necessária', 'Autorize o uso da câmera para fotografar o item.', [
          { text: 'Cancelar', style: 'cancel' },
          ...(permission.canAskAgain
            ? []
            : [
                {
                  text: 'Abrir ajustes',
                  onPress: () => {
                    void Linking.openSettings().catch(() =>
                      Alert.alert(
                        'Abra os ajustes',
                        'Autorize a câmera nos ajustes do seu dispositivo.',
                      ),
                    );
                  },
                },
              ]),
        ]);
        return;
      }
      setCameraVisible(true);
    } catch {
      Alert.alert('Câmera indisponível', 'Não foi possível acessar a câmera. Tente novamente.');
    }
  }

  function selectImage(image: LocalNodeImage): void {
    setCameraVisible(false);
    onChange(image);
  }

  function openGallery(): void {
    Keyboard.dismiss();
    void openLibrary();
  }

  async function openLibrary(): Promise<void> {
    try {
      applyResult(await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS));
    } catch {
      Alert.alert('Galeria indisponível', 'Não foi possível abrir a galeria. Tente novamente.');
    }
  }

  function applyResult(result: ImagePicker.ImagePickerResult): void {
    const asset = result.canceled ? undefined : result.assets[0];
    if (asset) {
      setCameraVisible(false);
      onChange({ uri: asset.uri, mimeType: asset.mimeType });
    }
  }

  return (
    <>
      {cameraVisible ? (
        <MediaPanel onClose={() => setCameraVisible(false)}>
          <ItemCamera
            onClose={() => setCameraVisible(false)}
            onCapture={selectImage}
            onOpenLibrary={openGallery}
          />
        </MediaPanel>
      ) : null}
      {value ? (
        <View className="h-[220px] overflow-hidden rounded-2xl bg-secondary">
          <AppImage
            accessibilityLabel="Foto do item"
            cachePolicy="memory-disk"
            className="h-full w-full"
            contentFit="cover"
            source={value.uri}
            transition={150}
          />
          <View className="absolute inset-x-3 bottom-3 flex-row justify-between">
            <Pressable
              accessibilityRole="button"
              className="h-10 flex-row items-center gap-2 rounded-full bg-card px-4 shadow-float active:bg-secondary"
              onPress={() => void openCamera()}>
              <AppIcon color={colors.foreground} name="camera" size={18} />
              <Text className="font-sans-bold text-[14px] text-foreground">Trocar foto</Text>
            </Pressable>
            <Pressable
              accessibilityLabel="Remover foto"
              accessibilityRole="button"
              className="h-10 w-10 items-center justify-center rounded-full bg-card shadow-float active:bg-secondary"
              onPress={() => onChange(null)}>
              <AppIcon color={colors.destructive} name="delete" size={18} />
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          accessibilityLabel="Tirar foto do item"
          accessibilityRole="button"
          className="h-[188px] items-center justify-center gap-2 rounded-[22px] border-2 border-dashed border-accent-border/40 bg-success-subtle active:bg-accent"
          onPress={() => void openCamera()}>
          <Icon3D name="camera" size={88} />
          <Text className="font-sans-bold text-[16px] text-foreground">Tirar foto do item</Text>
          <Pressable
            accessibilityLabel="Escolher foto da galeria"
            accessibilityRole="button"
            className="flex-row items-center gap-1.5 py-1 active:opacity-70"
            hitSlop={8}
            onPress={(event) => {
              event.stopPropagation();
              openGallery();
            }}>
            <Icon3D name="galeria-de-imagens" size={22} />
            <Text className="font-sans-semibold text-[14px] text-primary">
              ou escolher da galeria
            </Text>
          </Pressable>
        </Pressable>
      )}
    </>
  );
}
