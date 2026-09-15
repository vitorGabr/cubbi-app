import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import Sortable from 'react-native-sortables';

import { AddPhotoTile } from '@/features/nodes/components/photos/add-photo-tile';
import { MissingPhotoSession } from '@/features/nodes/components/photos/missing-photo-session';
import { PhotoGridTile } from '@/features/nodes/components/photos/photo-grid-tile';
import { parsePhotoFlowMode, usePhotoFlow } from '@/features/nodes/hooks/use-photo-flow';
import { type DraftPhoto, makeCover, removePhoto } from '@/features/nodes/services/photo-draft';
import { pickPhotosFromGallery } from '@/features/nodes/services/photo-gallery';
import { Button } from '@/shared/components/ui/button';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { IconButton } from '@/shared/components/ui/icon-button';
import { NativeHeader } from '@/shared/components/ui/native-header';
import { Screen } from '@/shared/components/ui/screen';
import { cn } from '@/shared/lib/cn';
import { hasNativeHeader } from '@/shared/lib/native-header';

type GridEntry = {
  key: string;
  photo: DraftPhoto | null;
};

const ADD_TILE_KEY = 'adicionar-foto';

export default function PhotoManagerRoute() {
  const params = useLocalSearchParams<{ session?: string; mode?: string }>();
  const flow = usePhotoFlow(params.session, parsePhotoFlowMode(params.mode));
  const scrollableRef = useAnimatedRef<Animated.ScrollView>();
  const session = flow.session;

  if (!session) {
    return <MissingPhotoSession />;
  }

  const { gate, photos } = flow;
  const reachedPremiumCap = gate.isPremium && photos.length >= gate.imagesPerNode;
  const entries: GridEntry[] = [
    ...photos.map((photo) => ({ key: photo.key, photo })),
    ...(reachedPremiumCap ? [] : [{ key: ADD_TILE_KEY, photo: null }]),
  ];
  const countLabel = gate.isPremium
    ? `${photos.length} de ${gate.imagesPerNode} fotos`
    : `${photos.length} ${photos.length === 1 ? 'foto' : 'fotos'}`;

  function addFromCamera(): void {
    if (flow.isSaving || !gate.requestSlot(photos.length)) {
      return;
    }
    router.push({
      pathname: '/photos/camera',
      params: { session: session?.id, mode: 'draft', reorder: 'no' },
    });
  }

  async function addFromGallery(): Promise<void> {
    if (flow.isSaving || !gate.requestSlot(photos.length)) {
      return;
    }
    flow.addFiles(await pickPhotosFromGallery(gate.remainingSlots(photos.length)));
  }

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <NativeHeader
        actions={[
          {
            label: 'OK',
            disabled: flow.isSaving,
            prominent: true,
            onPress: () => void flow.confirm(),
          },
        ]}
        leftAction={{ label: 'Voltar', icon: 'back', onPress: flow.requestClose }}
        title="Fotos do item"
      />
      {hasNativeHeader ? null : (
        <View className="flex-row items-center justify-between pt-3">
          <IconButton accessibilityLabel="Voltar" icon="back" onPress={flow.requestClose} />
          <Text className="font-sans-extrabold text-[18px] text-foreground">Fotos do item</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: flow.isSaving }}
            className="min-w-10 items-end"
            disabled={flow.isSaving}
            hitSlop={8}
            onPress={() => void flow.confirm()}>
            <Text
              className={cn(
                'font-sans-bold text-[15px] text-primary',
                flow.isSaving && 'opacity-50',
              )}>
              OK
            </Text>
          </Pressable>
        </View>
      )}
      <Text className="pt-1.5 font-sans text-[14px] text-muted-foreground" numberOfLines={1}>
        {`${session.title} · ${countLabel}`}
      </Text>

      <Animated.ScrollView
        ref={scrollableRef}
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 16 }}
        showsVerticalScrollIndicator={false}>
        <Sortable.Grid
          columnGap={12}
          columns={2}
          customHandle
          data={entries}
          keyExtractor={(entry) => entry.key}
          renderItem={({ item, index }) =>
            item.photo ? (
              <PhotoGridTile
                isCover={index === 0}
                photo={item.photo}
                onMakeCover={(key) => flow.setPhotos((current) => makeCover(current, key))}
                onRemove={(key) => flow.setPhotos((current) => removePhoto(current, key))}
              />
            ) : (
              <AddPhotoTile
                needsPremium={gate.needsPremium(photos.length)}
                onPress={addFromCamera}
              />
            )
          }
          rowGap={12}
          scrollableRef={scrollableRef}
          onDragEnd={({ data }) =>
            flow.setPhotos(() => data.flatMap((entry) => (entry.photo ? [entry.photo] : [])))
          }
        />

        <View className="mt-4 flex-row items-center gap-2.5 rounded-lg bg-inset px-3.5 py-3">
          <Icon3D name="etiqueta" size={28} />
          <Text className="min-w-0 flex-1 font-sans text-[13px] leading-4.75 text-muted-foreground">
            Toque em uma foto para definir como capa. Segure e arraste para reordenar.
          </Text>
        </View>
      </Animated.ScrollView>

      <View className="flex-row gap-2.5 pb-2 pt-3">
        {flow.isSaving ? (
          <Button className="flex-1" label={flow.savingLabel} pending />
        ) : (
          <>
            <Button
              className="flex-1"
              label="Tirar foto"
              leading={<Icon3D name="camera" size={26} />}
              onPress={addFromCamera}
            />
            <Button
              className="w-29.5"
              label="Galeria"
              leading={<Icon3D name="galeria-de-imagens" size={24} />}
              variant="secondary"
              onPress={() => void addFromGallery()}
            />
          </>
        )}
      </View>
    </Screen>
  );
}
