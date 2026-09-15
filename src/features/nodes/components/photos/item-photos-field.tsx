import { router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, Pressable, ScrollView, Text, View } from 'react-native';

import {
  CoverBadge,
  PremiumBadge,
  RemoveBadge,
} from '@/features/nodes/components/photos/photo-badges';
import { PhotoImage } from '@/features/nodes/components/photos/photo-image';
import { usePhotoSessionEditor } from '@/features/nodes/hooks/use-photo-session-editor';
import { removePhoto } from '@/features/nodes/services/photo-draft';
import { pickPhotosFromGallery } from '@/features/nodes/services/photo-gallery';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { cn } from '@/shared/lib/cn';

type ItemPhotosFieldProps = {
  sessionId: string;
};

/** Fotos do item durante o cadastro: ficam só no rascunho e sobem quando o item é salvo. */
export function ItemPhotosField({ sessionId }: ItemPhotosFieldProps) {
  const { gate, photos, addFiles, setPhotos } = usePhotoSessionEditor(sessionId);
  const [selected, setSelected] = useState(0);
  const current = Math.min(selected, Math.max(photos.length - 1, 0));
  const previewed = photos[current];

  function openCamera(): void {
    Keyboard.dismiss();
    if (gate.requestSlot(photos.length)) {
      router.push({ pathname: '/photos/camera', params: { session: sessionId, mode: 'draft' } });
    }
  }

  async function openGallery(): Promise<void> {
    Keyboard.dismiss();
    if (gate.requestSlot(photos.length)) {
      addFiles(await pickPhotosFromGallery(gate.remainingSlots(photos.length)));
    }
  }

  if (!previewed) {
    return (
      <Pressable
        accessibilityLabel="Tirar foto do item"
        accessibilityRole="button"
        className="h-[188px] items-center justify-center gap-2 rounded-[22px] border-2 border-dashed border-accent-border/40 bg-success-subtle active:bg-accent"
        onPress={openCamera}>
        <Icon3D name="camera" size={88} />
        <Text className="font-sans-bold text-[16px] text-foreground">Tirar foto do item</Text>
        <Pressable
          accessibilityLabel="Escolher foto da galeria"
          accessibilityRole="button"
          className="flex-row items-center gap-1.5 py-1 active:opacity-70"
          hitSlop={8}
          onPress={(event) => {
            event.stopPropagation();
            void openGallery();
          }}>
          <Icon3D name="galeria-de-imagens" size={22} />
          <Text className="font-sans-semibold text-[14px] text-primary">
            ou escolher da galeria
          </Text>
        </Pressable>
      </Pressable>
    );
  }

  const canAdd = !(gate.isPremium && photos.length >= gate.imagesPerNode);

  return (
    <View className="gap-3">
      <View className="h-[220px] overflow-hidden rounded-2xl bg-secondary">
        <PhotoImage
          accessibilityLabel={`Foto ${current + 1} de ${photos.length} do item`}
          className="h-full w-full"
          photo={previewed}
        />
        {current === 0 ? <CoverBadge /> : null}
        <View className="absolute bottom-2.5 right-2.5 rounded-[11px] bg-black/65 px-2.5 py-1.5">
          <Text className="font-sans-bold text-[12px] text-white">
            {`${current + 1} / ${photos.length}`}
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        contentContainerClassName="items-center gap-2.5 pr-2 pt-2"
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}>
        {photos.map((photo, index) => (
          <View key={photo.key} className="h-16 w-16">
            <Pressable
              accessibilityLabel={index === current ? 'Foto em destaque' : 'Ver esta foto'}
              accessibilityRole="button"
              accessibilityState={{ selected: index === current }}
              className={cn(
                'flex-1 overflow-hidden rounded-lg bg-secondary',
                index === current && 'border-2 border-primary',
              )}
              onPress={() => setSelected(index)}>
              <PhotoImage className="h-full w-full" photo={photo} />
            </Pressable>
            <Pressable
              accessibilityLabel="Remover foto"
              accessibilityRole="button"
              className="absolute -right-1.5 -top-1.5"
              hitSlop={8}
              onPress={() => setPhotos((draft) => removePhoto(draft, photo.key))}>
              <RemoveBadge size="sm" />
            </Pressable>
          </View>
        ))}
        {canAdd ? (
          <Pressable
            accessibilityLabel={
              gate.needsPremium(photos.length)
                ? 'Adicionar fotos, recurso Premium'
                : 'Adicionar fotos'
            }
            accessibilityRole="button"
            className="h-16 w-16 items-center justify-center rounded-lg border-2 border-dashed border-accent-border/40 bg-success-subtle active:bg-accent"
            onPress={openCamera}>
            <Icon3D name="camera" size={34} />
            {gate.needsPremium(photos.length) ? <PremiumBadge /> : null}
          </Pressable>
        ) : null}
      </ScrollView>

      <View className="flex-row items-center justify-between gap-3">
        <Text className="min-w-0 flex-1 font-sans text-[13px] text-muted-foreground">
          {photos.length === 1
            ? '1 foto · é a capa do item'
            : `${photos.length} fotos · a primeira é a capa`}
        </Text>
        {photos.length > 1 ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() =>
              router.push({
                pathname: '/photos/manage',
                params: { session: sessionId, mode: 'draft' },
              })
            }>
            <Text className="font-sans-bold text-[13px] text-primary">Reordenar</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
