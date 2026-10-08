import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Text, View } from 'react-native';

import { PhotoAnalyzing } from '@/features/photo-catalog/components/photo-analyzing';
import { PhotoCaptureIntro } from '@/features/photo-catalog/components/photo-capture-intro';
import { PhotoReview } from '@/features/photo-catalog/components/photo-review';
import { usePhotoCatalog } from '@/features/photo-catalog/hooks/use-photo-catalog';
import { takeCatalogPhoto } from '@/features/photo-catalog/services/catalog-photo-inbox';
import { IconButton } from '@/shared/components/ui/icon-button';
import { NativeHeader } from '@/shared/components/ui/native-header';
import { Screen } from '@/shared/components/ui/screen';
import { hasNativeHeader } from '@/shared/lib/native-header';

type PhotoCatalogParams = {
  placeId: string;
  placeTitle: string;
  placeParentId?: string;
};

export default function PhotoCatalogScreen() {
  const { t } = useTranslation(['catalog', 'common']);
  const params = useLocalSearchParams<PhotoCatalogParams>();
  const catalog = usePhotoCatalog({
    id: params.placeId,
    title: params.placeTitle,
    parentId: params.placeParentId || null,
  });
  const analyze = useRef(catalog.analyze);

  useEffect(() => {
    analyze.current = catalog.analyze;
  });

  useFocusEffect(
    useCallback(() => {
      const photoUri = takeCatalogPhoto();

      if (photoUri) {
        analyze.current(photoUri);
      }
    }, []),
  );

  function close(): void {
    if (catalog.phase !== 'review' || catalog.selectedCount === 0) {
      router.back();
      return;
    }

    Alert.alert(t('catalog:discardTitle'), t('catalog:discardBody'), [
      { text: t('common:cancel'), style: 'cancel' },
      { text: t('catalog:discard'), style: 'destructive', onPress: () => router.back() },
    ]);
  }

  async function save(): Promise<void> {
    if (await catalog.save()) {
      router.back();
    }
  }

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <NativeHeader
        leftAction={{ label: t('common:close'), icon: 'close', onPress: close }}
        title={t('catalog:title')}
      />
      {hasNativeHeader ? null : (
        <View className="min-h-14 flex-row items-center gap-3 py-2">
          <IconButton accessibilityLabel={t('common:close')} icon="close" onPress={close} />
          <Text className="min-w-0 flex-1 font-sans-extrabold text-lg text-foreground">
            {t('catalog:title')}
          </Text>
        </View>
      )}

      {catalog.phase === 'analyzing' ? <PhotoAnalyzing photoUri={catalog.photoUri} /> : null}

      {catalog.phase === 'capture' ? (
        <PhotoCaptureIntro
          canRetry={catalog.photoUri !== undefined}
          error={catalog.analysisError}
          placeTitle={params.placeTitle}
          onPickFromGallery={() => void catalog.pickFromGallery()}
          onRetry={catalog.retryAnalysis}
          onTakePhoto={openCamera}
        />
      ) : null}

      {catalog.phase === 'review' ? (
        <PhotoReview
          drafts={catalog.drafts}
          exceedsPlan={catalog.exceedsPlan}
          isSaving={catalog.isSaving}
          remaining={catalog.remaining}
          saveError={catalog.saveError}
          selectedCount={catalog.selectedCount}
          photoUri={catalog.photoUri}
          placeTitle={params.placeTitle}
          onAddBlank={catalog.addBlank}
          onSelectAll={catalog.setAllSelected}
          onChange={catalog.change}
          onRetake={openCamera}
          onSave={() => void save()}
        />
      ) : null}
    </Screen>
  );
}

function openCamera(): void {
  router.push('/photo-catalog/camera');
}
