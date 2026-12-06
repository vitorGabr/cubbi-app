import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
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
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { useCSSVariable } from 'uniwind';

import { PremiumBadge, RemoveBadge } from '@/features/nodes/components/photos/photo-badges';
import type { ItemIconName } from '@/features/nodes/services/item-icon';
import type { NodeImage } from '@/features/nodes/types/node.types';
import type { NodeMenu } from '@/shared/components/ui/action-sheet';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { Button } from '@/shared/components/ui/button';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { IconButton } from '@/shared/components/ui/icon-button';
import { NativeHeader } from '@/shared/components/ui/native-header';
import { cn } from '@/shared/lib/cn';
import { hasNativeHeader } from '@/shared/lib/native-header';

const HERO_HEIGHT = 300;
const EMPTY_HERO_HEIGHT = 260;
const PARALLAX_RATE = 0.5;

type ItemPhotoHeroProps = {
  title: string;
  icon: ItemIconName;
  images: NodeImage[];
  scrollOffset: SharedValue<number>;
  topInset: number;
  canAddPhotos: boolean;
  addNeedsPremium: boolean;
  menu: NodeMenu;
  onAddPhotos: () => void;
  onDeletePhoto: (image: NodeImage) => void;
};

export function ItemPhotoHero({
  title,
  icon,
  images,
  scrollOffset,
  topInset,
  canAddPhotos,
  addNeedsPremium,
  menu,
  onAddPhotos,
  onDeletePhoto,
}: ItemPhotoHeroProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const heroGradient = useCSSVariable(['--color-tint-teal', '--color-tint-mint']) as [
    string,
    string,
  ];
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

  const hasPhotos = images.length > 0;
  const heroHeight = (hasPhotos ? HERO_HEIGHT : EMPTY_HERO_HEIGHT) + topInset;
  const parallaxStyle = useAnimatedStyle(() => {
    const offset = scrollOffset.value;

    if (offset < 0) {
      return { transform: [{ translateY: offset / 2 }, { scale: 1 - offset / heroHeight }] };
    }

    return { transform: [{ translateY: offset * PARALLAX_RATE }] };
  });

  return (
    <Animated.View style={parallaxStyle}>
      <LinearGradient colors={heroGradient} style={{ height: heroHeight }}>
        {hasPhotos ? (
          <FlatList
            ref={listRef}
            data={images}
            getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
            horizontal
            keyExtractor={(image) => image.id}
            pagingEnabled
            renderItem={({ item, index }) => (
              <AppImage
                accessibilityLabel={t('nodes:itemDetails.photoNOf', {
                  index: index + 1,
                  total: images.length,
                  title,
                })}
                cachePolicy="disk"
                contentFit="cover"
                recyclingKey={item.id}
                source={{ uri: item.url, cacheKey: `image-${item.id}` }}
                style={{ width, height: heroHeight }}
                transition={200}
              />
            )}
            showsHorizontalScrollIndicator={false}
            style={{ width, height: heroHeight }}
            onMomentumScrollEnd={settlePage}
          />
        ) : (
          <View
            className="flex-1 items-center justify-center pb-20"
            style={{ paddingTop: topInset }}>
            <View className="absolute h-44 w-44 rounded-full bg-white/40 dark:bg-white/5" />
            <GlyphTile name={icon} size={120} />
            <View className="-mt-1 h-2 w-18 rounded-full bg-foreground/10" />
          </View>
        )}

        {/* No iOS voltar e "mais opções" ficam no header nativo, transparente sobre a foto. */}
        <NativeHeader
          menu={{
            ...menu,
            label: t('nodes:environments.header.moreOptions'),
            icon: 'more-vertical',
          }}
        />
        {hasNativeHeader ? null : (
          <View
            className="absolute inset-x-5 flex-row items-center justify-between"
            style={{ top: topInset + 12 }}>
            <IconButton
              accessibilityLabel={t('common:back')}
              icon="back"
              variant="floating"
              onPress={() => router.back()}
            />
            <IconButton
              accessibilityLabel={t('nodes:environments.header.moreOptions')}
              icon="more-vertical"
              variant="floating"
              onPress={menu.open}
            />
          </View>
        )}

        {hasPhotos ? (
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
                    addNeedsPremium
                      ? t('nodes:photos.addPhotosPremium')
                      : t('nodes:photos.addPhotos')
                  }
                  accessibilityRole="button"
                  className="h-13.5 w-13.5 items-center justify-center rounded-md border-2 border-dashed border-primary bg-white/80 active:opacity-80 dark:bg-card/80"
                  onPress={onAddPhotos}>
                  <GlyphTile name="camera" size={32} />
                  {addNeedsPremium ? (
                    <PremiumBadge />
                  ) : (
                    <View className="absolute -right-1.5 -top-1.5 h-5.5 w-5.5 items-center justify-center rounded-full border-2 border-white bg-primary">
                      <AppIcon
                        colorClassName="accent-primary-foreground"
                        name="add"
                        size={12}
                        strokeWidth={3}
                      />
                    </View>
                  )}
                </Pressable>
              ) : null}
            </ScrollView>
            <View className="mb-3 rounded-full bg-black/65 px-2.5 py-1.5">
              <Text className="font-sans-bold text-xs text-white">
                {`${current + 1} / ${images.length}`}
              </Text>
            </View>
          </View>
        ) : null}
        {!hasPhotos && canAddPhotos ? (
          <AddFirstPhotoButton needsPremium={addNeedsPremium} onPress={onAddPhotos} />
        ) : null}
      </LinearGradient>
    </Animated.View>
  );
}

type AddFirstPhotoButtonProps = {
  needsPremium: boolean;
  onPress: () => void;
};

function AddFirstPhotoButton({ needsPremium, onPress }: AddFirstPhotoButtonProps) {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <View className="absolute inset-x-0 bottom-12 items-center">
      <View>
        <Button
          accessibilityLabel={
            needsPremium ? t('nodes:photos.addPhotoPremium') : t('nodes:photos.addPhoto')
          }
          icon="camera"
          label={t('nodes:photos.addPhoto')}
          size="sm"
          variant="inverse"
          onPress={onPress}
        />
        {needsPremium ? <PremiumBadge /> : null}
      </View>
    </View>
  );
}

type PhotoThumbProps = {
  image: NodeImage;
  selected: boolean;
  onSelect: () => void;
  onDelete: () => void;
};

function PhotoThumb({ image, selected, onSelect, onDelete }: PhotoThumbProps) {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <View className="h-13.5 w-13.5 rounded-md border border-border bg-card">
      <Pressable
        accessibilityLabel={selected ? t('nodes:photos.featured') : t('nodes:photos.viewPhoto')}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        className={cn('flex-1 overflow-hidden rounded-md', selected && 'border-2 border-primary')}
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
          accessibilityLabel={t('nodes:photos.deleteThisPhoto')}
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
