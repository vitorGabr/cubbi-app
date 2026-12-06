import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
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
import type { PhotoStart } from '@/features/nodes/services/photo-start';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { cn } from '@/shared/lib/cn';

type ItemPhotosFieldProps = {
  sessionId: string;
  autoStart?: PhotoStart;
  onAutoStart?: () => void;
};

/** Fotos do item durante o cadastro: ficam só no rascunho e sobem quando o item é salvo. */
export function ItemPhotosField({ sessionId, autoStart, onAutoStart }: ItemPhotosFieldProps) {
  const { t } = useTranslation(['nodes', 'common']);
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

  const autoStarted = useRef(false);
  useEffect(() => {
    if (!autoStart || autoStarted.current) return;
    autoStarted.current = true;
    onAutoStart?.();
    if (autoStart === 'camera') {
      openCamera();
    } else {
      void openGallery();
    }
  });

  if (!previewed) {
    return (
      <Pressable
        accessibilityLabel={t('nodes:photos.takeItemPhoto')}
        accessibilityRole="button"
        className="h-[188px] items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-placeholder-border bg-placeholder active:opacity-85"
        onPress={openCamera}>
        <AppIcon
          colorClassName="accent-muted-foreground"
          name="camera"
          size={40}
          strokeWidth={1.4}
        />
        <Text className="font-sans-semibold text-base text-foreground">
          {t('nodes:photos.takeItemPhoto')}
        </Text>
        <Pressable
          accessibilityLabel={t('nodes:photos.pickFromGallery')}
          accessibilityRole="button"
          className="flex-row items-center gap-1.5 py-1 active:opacity-70"
          hitSlop={8}
          onPress={(event) => {
            event.stopPropagation();
            void openGallery();
          }}>
          <AppIcon colorClassName="accent-primary" name="gallery" size={18} />
          <Text className="font-sans-semibold text-sm text-primary">
            {t('nodes:photos.orGallery')}
          </Text>
        </Pressable>
      </Pressable>
    );
  }

  const canAdd = gate.canAdd(photos.length);

  return (
    <View className="gap-3">
      <View className="h-[220px] overflow-hidden rounded-2xl bg-secondary">
        <PhotoImage
          accessibilityLabel={t('nodes:photos.photoNOfItem', {
            current: current + 1,
            total: photos.length,
          })}
          className="h-full w-full"
          photo={previewed}
        />
        {current === 0 ? <CoverBadge /> : null}
        <View className="absolute bottom-2.5 right-2.5 rounded-full bg-black/65 px-2.5 py-1.5">
          <Text className="font-sans-bold text-xs text-white">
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
              accessibilityLabel={
                index === current ? t('nodes:photos.featured') : t('nodes:photos.viewPhoto')
              }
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
              accessibilityLabel={t('nodes:photos.removePhoto')}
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
                ? t('nodes:photos.addPhotosPremium')
                : t('nodes:photos.addPhotos')
            }
            accessibilityRole="button"
            className="h-16 w-16 items-center justify-center rounded-lg border-2 border-dashed border-placeholder-border bg-placeholder active:opacity-85"
            onPress={openCamera}>
            <AppIcon colorClassName="accent-muted-foreground" name="camera" size={22} />
            {gate.needsPremium(photos.length) ? <PremiumBadge /> : null}
          </Pressable>
        ) : null}
      </ScrollView>

      <View className="flex-row items-center justify-between gap-3">
        <Text className="min-w-0 flex-1 font-sans text-footnote text-muted-foreground">
          {t('nodes:photos.countWithCover', { count: photos.length })}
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
            <Text className="font-sans-bold text-footnote text-primary">
              {t('nodes:photos.reorder')}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
