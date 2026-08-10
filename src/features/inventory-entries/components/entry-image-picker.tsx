import * as ImagePicker from 'expo-image-picker';
import { Alert, Pressable, Text, View } from 'react-native';

import type { LocalEntryImage } from '@/features/inventory-entries/types/inventory-entry.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { colors } from '@/shared/design/theme';

type EntryImagePickerProps = {
  value?: LocalEntryImage;
  onChange: (image: LocalEntryImage | undefined) => void;
};

export function EntryImagePicker({ value, onChange }: EntryImagePickerProps) {
  async function openLibrary(): Promise<void> {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });
    applyResult(result);
  }

  async function openCamera(): Promise<void> {
    const permission = await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permissão necessária', 'Autorize o uso da câmera para tirar a foto.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });
    applyResult(result);
  }

  function applyResult(result: ImagePicker.ImagePickerResult): void {
    if (!result.canceled) {
      const asset = result.assets[0];
      onChange(asset ? { uri: asset.uri, mimeType: asset.mimeType } : undefined);
    }
  }

  function chooseSource(): void {
    Alert.alert('Adicionar foto', 'Escolha como deseja registrar este item.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Galeria', onPress: () => void openLibrary() },
      { text: 'Tirar foto', onPress: () => void openCamera() },
    ]);
  }

  if (value) {
    return (
      <View className="overflow-hidden rounded-tile border border-line bg-white">
        <AppImage
          accessibilityLabel="Prévia da foto selecionada"
          cachePolicy="memory-disk"
          className="h-56 w-full"
          contentFit="cover"
          source={value.uri}
          transition={180}
        />
        <View className="flex-row gap-2 p-3">
          <Pressable
            accessibilityRole="button"
            className="min-h-11 flex-1 items-center justify-center rounded-icon bg-brand-soft active:opacity-70"
            onPress={chooseSource}>
            <Text className="font-jakarta-bold text-[15px] text-brand-strong">Trocar foto</Text>
          </Pressable>
          <Pressable
            accessibilityLabel="Remover foto selecionada"
            accessibilityRole="button"
            className="h-11 w-11 items-center justify-center rounded-icon bg-danger-soft active:opacity-70"
            onPress={() => onChange(undefined)}>
            <AppIcon color={colors.danger} name="delete" size={20} />
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      className="items-center gap-2.5 rounded-tile border-2 border-dashed border-brand-border bg-brand-soft px-5 py-7 active:opacity-75"
      onPress={chooseSource}>
      <View className="h-13 w-13 items-center justify-center rounded-full bg-white">
        <AppIcon color={colors.brand} name="camera" size={24} />
      </View>
      <Text className="font-jakarta-bold text-[15px] text-brand-strong">Tirar foto do local</Text>
      <Text className="text-center font-jakarta text-xs text-muted">
        A foto ajuda a lembrar exatamente onde está
      </Text>
    </Pressable>
  );
}
