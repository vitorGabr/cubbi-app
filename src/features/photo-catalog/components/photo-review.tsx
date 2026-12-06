import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';

import { PhotoItemCard } from '@/features/photo-catalog/components/photo-item-card';
import {
  MAX_ITEMS_PER_SAVE,
  type PhotoItemDraftChanges,
} from '@/features/photo-catalog/services/photo-review';
import type { PhotoItemDraft } from '@/features/photo-catalog/types/photo-catalog.types';
import { EmptyState } from '@/shared/components/feedback/empty-state';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { Button } from '@/shared/components/ui/button';
import { haptics } from '@/shared/lib/haptics';
import { getApiErrorMessage } from '@/shared/services/api-error';

type PhotoReviewProps = {
  drafts: PhotoItemDraft[];
  photoUri: string | undefined;
  placeTitle: string;
  selectedCount: number;
  remaining: number | undefined;
  exceedsPlan: boolean;
  isSaving: boolean;
  saveError: unknown;
  onChange: (key: string, changes: PhotoItemDraftChanges) => void;
  onSelectAll: (selected: boolean) => void;
  onAddBlank: () => void;
  onRetake: () => void;
  onSave: () => void;
};

export function PhotoReview({
  drafts,
  photoUri,
  placeTitle,
  selectedCount,
  remaining,
  exceedsPlan,
  isSaving,
  saveError,
  onChange,
  onSelectAll,
  onAddBlank,
  onRetake,
  onSave,
}: PhotoReviewProps) {
  const { t } = useTranslation('catalog');

  if (drafts.length === 0) {
    return (
      <EmptyState
        actionIcon="camera"
        actionLabel={t('retake')}
        description={t('emptyDescription')}
        illustration="nada-encontrado"
        title={t('emptyTitle')}
        onAction={onRetake}
      />
    );
  }

  const checkedCount = drafts.filter((draft) => draft.selected).length;
  const allChecked = checkedCount === drafts.length;
  const tooMany = selectedCount > MAX_ITEMS_PER_SAVE;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1">
      <FlatList
        contentContainerClassName="gap-3 pb-6 pt-2"
        data={drafts}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(draft) => draft.key}
        ListFooterComponent={
          <View className="gap-1 pt-1">
            <Pressable
              accessibilityRole="button"
              className="h-14 flex-row items-center justify-center gap-2 rounded-xl border-[1.5px] border-dashed border-border-strong active:bg-secondary"
              onPress={() => {
                haptics.tap();
                onAddBlank();
              }}>
              <AppIcon colorClassName="accent-primary" name="add" size={18} />
              <Text className="font-sans-bold text-subhead text-primary">{t('addItem')}</Text>
            </Pressable>
            <Button
              icon="camera"
              label={t('retake')}
              size="sm"
              variant="ghost"
              onPress={onRetake}
            />
          </View>
        }
        ListHeaderComponent={
          <View className="gap-4 pb-1">
            <View className="flex-row items-center gap-3.5">
              {photoUri ? (
                <AppImage
                  accessibilityIgnoresInvertColors
                  className="h-16 w-16 rounded-xl bg-inset"
                  contentFit="cover"
                  source={{ uri: photoUri }}
                />
              ) : null}
              <View className="min-w-0 flex-1">
                <Text className="font-sans-bold text-xs uppercase tracking-wider text-primary">
                  {t('found', { count: drafts.length })}
                </Text>
                <Text className="font-sans-extrabold text-2xl tracking-tight text-foreground">
                  {t('reviewTitle')}
                </Text>
                <Text className="font-sans text-subhead text-muted-foreground" numberOfLines={1}>
                  {t('reviewPlace', { place: placeTitle })}
                </Text>
              </View>
            </View>

            <View className="flex-row items-center justify-between gap-3 rounded-lg bg-inset px-4 py-3">
              <View className="min-w-0 flex-1 gap-0.5">
                <Text className="font-sans-bold text-subhead text-foreground">
                  {t('selectedCount', { selected: checkedCount, total: drafts.length })}
                </Text>
                <Text className="font-sans text-footnote text-muted-foreground">
                  {t('reviewHint')}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => {
                  haptics.selection();
                  onSelectAll(!allChecked);
                }}>
                <Text className="font-sans-bold text-footnote text-primary">
                  {allChecked ? t('selectNone') : t('selectAll')}
                </Text>
              </Pressable>
            </View>
          </View>
        }
        renderItem={({ item, index }) => (
          <PhotoItemCard
            draft={item}
            index={index}
            onChange={(changes) => onChange(item.key, changes)}
          />
        )}
        showsVerticalScrollIndicator={false}
      />

      <View className="-mx-5 gap-3 border-t border-border-soft bg-background px-5 pb-4 pt-3">
        {exceedsPlan && remaining !== undefined ? (
          <View className="flex-row items-center justify-between gap-3 rounded-lg bg-warning-soft px-4 py-3">
            <Text className="min-w-0 flex-1 font-sans-semibold text-sm leading-5 text-warning-foreground">
              {t('planRemaining', { count: remaining })}
            </Text>
            <Button
              label={t('seePlans')}
              size="sm"
              variant="link"
              onPress={() => router.push('/subscription')}
            />
          </View>
        ) : null}
        {saveError ? (
          <Text className="text-center font-sans text-sm leading-5 text-destructive">
            {getApiErrorMessage(saveError)}
          </Text>
        ) : null}
        <Button
          disabled={selectedCount === 0 || exceedsPlan || tooMany}
          icon={selectedCount === 0 ? undefined : 'check'}
          label={selectedCount === 0 ? t('saveNone') : t('save', { count: selectedCount })}
          pending={isSaving}
          onPress={onSave}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
