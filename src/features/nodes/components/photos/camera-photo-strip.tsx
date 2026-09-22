import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import {
  CoverBadge,
  PremiumBadge,
  RemoveBadge,
} from '@/features/nodes/components/photos/photo-badges';
import { PhotoImage } from '@/features/nodes/components/photos/photo-image';
import type { DraftPhoto } from '@/features/nodes/services/photo-draft';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { cn } from '@/shared/lib/cn';

type CameraPhotoStripProps = {
  photos: DraftPhoto[];
  canAdd: boolean;
  disabled: boolean;
  needsPremium: boolean;
  showReorder: boolean;
  onAdd: () => void;
  onRemove: (key: string) => void;
  onReorder: () => void;
};

export function CameraPhotoStrip({
  photos,
  canAdd,
  disabled,
  needsPremium,
  showReorder,
  onAdd,
  onRemove,
  onReorder,
}: CameraPhotoStripProps) {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <View className="mx-3 mt-3 rounded-panel bg-white/10 px-3 pb-3 pt-3">
      <View className="flex-row items-center justify-between px-1">
        <Text className="font-sans-bold text-xs tracking-wider text-white/70">
          {t('nodes:photos.stripTitle')}
        </Text>
        {showReorder ? (
          <Pressable accessibilityRole="button" disabled={disabled} hitSlop={8} onPress={onReorder}>
            <Text className="font-sans-bold text-xs text-camera-accent">
              {t('nodes:photos.reorder')}
            </Text>
          </Pressable>
        ) : null}
      </View>
      <ScrollView
        horizontal
        contentContainerClassName="items-center gap-2 pr-2 pt-2"
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}>
        {photos.map((photo, index) => (
          <View key={photo.key} className="h-17 w-17">
            <View
              className={cn(
                'flex-1 overflow-hidden rounded-lg bg-white/10',
                index === 0 && 'border-2 border-camera-accent',
              )}>
              <PhotoImage className="h-full w-full" photo={photo} />
            </View>
            {index === 0 ? <CoverBadge size="sm" /> : null}
            <Pressable
              accessibilityLabel={t('nodes:photos.removePhoto')}
              accessibilityRole="button"
              className="absolute -right-1.5 -top-1.5"
              disabled={disabled}
              hitSlop={8}
              onPress={() => onRemove(photo.key)}>
              <RemoveBadge size="sm" />
            </Pressable>
          </View>
        ))}
        {canAdd ? (
          <Pressable
            accessibilityLabel={
              needsPremium ? t('nodes:photos.addMorePremium') : t('nodes:photos.addMore')
            }
            accessibilityRole="button"
            className="h-17 w-17 items-center justify-center gap-0.5 rounded-lg border-2 border-dashed border-white/35 active:bg-white/10"
            disabled={disabled}
            onPress={onAdd}>
            <AppIcon color="rgba(255,255,255,0.85)" name="add" size={18} strokeWidth={2.5} />
            <Text className="font-sans-bold text-2xs text-white/80">{t('nodes:photos.more')}</Text>
            {needsPremium ? <PremiumBadge /> : null}
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}
