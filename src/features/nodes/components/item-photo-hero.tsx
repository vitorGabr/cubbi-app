import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import {
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { PremiumBadge, RemoveBadge } from '@/features/nodes/components/photos/photo-badges';
import type { ItemIconName } from '@/features/nodes/services/item-icon';
import type { NodeImage } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { IconButton } from '@/shared/components/ui/icon-button';
import { useTints } from '@/shared/design/use-colors';
import { cn } from '@/shared/lib/cn';

const HERO_HEIGHT = 380;
const PHOTO_SIZE = 240;

type ItemPhotoHeroProps = {
  title: string;
  icon: ItemIconName;
  images: NodeImage[];
  topInset: number;
  canAddPhotos: boolean;
  addNeedsPremium: boolean;
  onBack: () => void;
  onMore: () => void;
  onAddPhotos: () => void;
  onDeletePhoto: (image: NodeImage) => void;
};

export function ItemPhotoHero({
  title,
  icon,
  images,
  topInset,
  canAddPhotos,
  addNeedsPremium,
  onBack,
  onMore,
  onAddPhotos,
  onDeletePhoto,
}: ItemPhotoHeroProps) {
  const tints = useTints();
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<NodeImage>>(null);
  const [selected, setSelected] = useState(0);
  const current = Math.min(selected, Math.max(images.length - 1, 0));

  function select(index: number): void {
    setSelected(index);
    listRef.current?.scrollToIndex({ index, animated: true });
  }

  function settlePage(event: NativeSyntheticEvent<NativeScrollEvent>): void {
    setSelected(Math.round(event.nativeEvent.contentOffset.x / width));
  }

  return (
    <LinearGradient colors={[tints.teal, tints.mint]} style={{ height: HERO_HEIGHT + topInset }}>
      <View className="flex-1 items-center justify-center" style={{ paddingTop: topInset }}>
        <View className="absolute h-75 w-75 rounded-full bg-white/45 dark:bg-white/5" />
        <View className="absolute h-50 w-50 rounded-full bg-white/60 dark:bg-white/8" />
        <Link.AppleZoomTarget>
          {images.length > 0 ? (
            <View style={{ width, height: PHOTO_SIZE }}>
              <FlatList
                ref={listRef}
                data={images}
                getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
                horizontal
                keyExtractor={(image) => image.id}
                pagingEnabled
                renderItem={({ item, index }) => (
                  <View
                    className="items-center justify-center"
                    style={{ width, height: PHOTO_SIZE }}>
                    <AppImage
                      accessibilityLabel={`Foto ${index + 1} de ${images.length} de ${title}`}
                      cachePolicy="disk"
                      className="h-60 w-60 rounded-full"
                      contentFit="cover"
                      recyclingKey={item.id}
                      source={{ uri: item.url, cacheKey: `image-${item.id}` }}
                      transition={200}
                    />
                  </View>
                )}
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={settlePage}
              />
            </View>
          ) : (
            <Icon3D name={icon} size={200} />
          )}
        </Link.AppleZoomTarget>
      </View>

      <View
        className="absolute inset-x-5 flex-row items-center justify-between"
        style={{ top: topInset + 12 }}>
        <IconButton accessibilityLabel="Voltar" icon="back" variant="floating" onPress={onBack} />
        <IconButton
          accessibilityLabel="Mais opções"
          icon="more-vertical"
          variant="floating"
          onPress={onMore}
        />
      </View>

      <View className="absolute inset-x-5 bottom-8 flex-row items-end gap-2">
        <ScrollView
          horizontal
          className="flex-1"
          contentContainerClassName="items-center gap-2 pr-2 pt-2"
          showsHorizontalScrollIndicator={false}>
          {images.map((image, index) => (
            <PhotoThumb
              key={image.id}
              image={image}
              selected={index === current}
              onDelete={() => onDeletePhoto(image)}
              onSelect={() => select(index)}
            />
          ))}
          {canAddPhotos ? (
            <Pressable
              accessibilityLabel={
                addNeedsPremium ? 'Adicionar fotos, recurso Premium' : 'Adicionar fotos'
              }
              accessibilityRole="button"
              className="h-[54px] w-[54px] items-center justify-center rounded-[15px] border-2 border-dashed border-primary bg-white/80 active:opacity-80 dark:bg-card/80"
              onPress={onAddPhotos}>
              <Icon3D name="camera" size={32} />
              {addNeedsPremium ? (
                <PremiumBadge className="absolute -top-2" />
              ) : (
                <View className="absolute -right-1.5 -top-1.5 h-[22px] w-[22px] items-center justify-center rounded-full border-2 border-white bg-primary">
                  <AppIcon color="#FFFFFF" name="add" size={12} strokeWidth={3} />
                </View>
              )}
            </Pressable>
          ) : null}
        </ScrollView>
        {images.length > 0 ? (
          <View className="mb-3 rounded-[11px] bg-[#111827]/70 px-2.5 py-1.5">
            <Text className="font-sans-bold text-[12px] text-white">
              {`${current + 1} / ${images.length}`}
            </Text>
          </View>
        ) : null}
      </View>
    </LinearGradient>
  );
}

type PhotoThumbProps = {
  image: NodeImage;
  selected: boolean;
  onSelect: () => void;
  onDelete: () => void;
};

function PhotoThumb({ image, selected, onSelect, onDelete }: PhotoThumbProps) {
  return (
    <View className="h-[54px] w-[54px] rounded-[15px] bg-card shadow-float">
      <Pressable
        accessibilityLabel={selected ? 'Foto em destaque' : 'Ver esta foto'}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        className={cn(
          'flex-1 overflow-hidden rounded-[15px]',
          selected && 'border-2 border-primary',
        )}
        onPress={onSelect}>
        <AppImage
          cachePolicy="disk"
          className="h-full w-full"
          contentFit="cover"
          recyclingKey={image.id}
          source={{ uri: image.url, cacheKey: `image-${image.id}` }}
        />
      </Pressable>
      {selected ? (
        <Pressable
          accessibilityLabel="Excluir esta foto"
          accessibilityRole="button"
          className="absolute -right-1.5 -top-1.5"
          hitSlop={8}
          onPress={onDelete}>
          <RemoveBadge size="sm" />
        </Pressable>
      ) : null}
    </View>
  );
}
