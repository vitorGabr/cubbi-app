import * as ImagePicker from 'expo-image-picker';
import { Alert, Pressable, Text, View } from 'react-native';

import type { LocalNodeImage } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { colors } from '@/shared/design/theme';

type ItemPhotoBoxProps = {
  /** Foto escolhida agora (`uri` local) ou já salva (`uri` remota). */
  value?: { uri: string } | null;
  onChange: (image: LocalNodeImage | null) => void;
};

const PICKER_OPTIONS = {
  mediaTypes: ['images'],
  allowsEditing: true,
  quality: 0.8,
} satisfies ImagePicker.ImagePickerOptions;

/** Caixa tracejada "Tirar foto do item / ou escolher da galeria" do formulário de item. */
export function ItemPhotoBox({ value, onChange }: ItemPhotoBoxProps) {
  async function openCamera(): Promise<void> {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permissão necessária', 'Autorize o uso da câmera para fotografar o item.');
      return;
    }
    applyResult(await ImagePicker.launchCameraAsync(PICKER_OPTIONS));
  }

  async function openLibrary(): Promise<void> {
    applyResult(await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS));
  }

  function applyResult(result: ImagePicker.ImagePickerResult): void {
    const asset = result.canceled ? undefined : result.assets[0];
    if (asset) {
      onChange({ uri: asset.uri, mimeType: asset.mimeType });
    }
  }

  if (value) {
    return (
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
    );
  }

  return (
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
        onPress={() => void openLibrary()}>
        <Icon3D name="galeria-de-imagens" size={22} />
        <Text className="font-sans-semibold text-[14px] text-primary">ou escolher da galeria</Text>
      </Pressable>
    </Pressable>
  );
}
