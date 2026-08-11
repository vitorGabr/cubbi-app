import * as ImagePicker from 'expo-image-picker';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';

import {
  useDeleteAvatarMutation,
  useUploadAvatarMutation,
} from '@/features/users/hooks/use-avatar-mutations';
import type { LocalAvatarImage } from '@/features/users/types/user.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { colors, shadows } from '@/shared/design/theme';
import { getApiErrorMessage } from '@/shared/services/api-error';

type ProfileAvatarProps = {
  name: string;
  imageUrl: string | null;
};

export function ProfileAvatar({ name, imageUrl }: ProfileAvatarProps) {
  const uploadMutation = useUploadAvatarMutation();
  const deleteMutation = useDeleteAvatarMutation();
  const isBusy = uploadMutation.isPending || deleteMutation.isPending;
  const initial = name.trim().charAt(0).toUpperCase() || '?';

  function submit(image: LocalAvatarImage): void {
    uploadMutation.mutate(image, {
      onError: (error: unknown) =>
        Alert.alert('Não foi possível enviar a foto', getApiErrorMessage(error)),
    });
  }

  function applyResult(result: ImagePicker.ImagePickerResult): void {
    if (result.canceled) {
      return;
    }

    const asset = result.assets[0];

    if (asset) {
      submit({ uri: asset.uri, mimeType: asset.mimeType });
    }
  }

  async function openLibrary(): Promise<void> {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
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
      aspect: [1, 1],
      quality: 0.9,
    });
    applyResult(result);
  }

  function removeAvatar(): void {
    deleteMutation.mutate(undefined, {
      onError: (error: unknown) =>
        Alert.alert('Não foi possível remover a foto', getApiErrorMessage(error)),
    });
  }

  function chooseSource(): void {
    Alert.alert('Foto do perfil', 'Escolha como deseja atualizar sua foto.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Galeria', onPress: () => void openLibrary() },
      { text: 'Tirar foto', onPress: () => void openCamera() },
      ...(imageUrl
        ? [{ text: 'Remover', style: 'destructive' as const, onPress: removeAvatar }]
        : []),
    ]);
  }

  return (
    <Pressable
      accessibilityHint="Toque para trocar a foto do perfil"
      accessibilityLabel={`Foto de ${name}`}
      accessibilityRole="button"
      disabled={isBusy}
      onPress={chooseSource}>
      <View
        className="h-24 w-24 items-center justify-center overflow-hidden rounded-full border-[3px] border-white bg-accent"
        style={{ boxShadow: shadows.float }}>
        {imageUrl ? (
          <AppImage
            cachePolicy="memory-disk"
            className="h-full w-full"
            contentFit="cover"
            source={imageUrl}
            transition={180}
          />
        ) : (
          <Text className="font-sans-extrabold text-[34px] text-accent-foreground">{initial}</Text>
        )}
        {isBusy && (
          <View
            className="absolute inset-0 items-center justify-center"
            style={{ backgroundColor: 'rgba(30, 37, 35, 0.4)' }}>
            <ActivityIndicator color={colors.card} />
          </View>
        )}
      </View>
      <View className="absolute -bottom-0.5 -right-0.5 h-8 w-8 items-center justify-center rounded-full border-[3px] border-background bg-primary">
        <AppIcon color={colors.primaryForeground} name="edit" size={14} strokeWidth={2.2} />
      </View>
    </Pressable>
  );
}
