import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { BibiMascot } from '@/shared/components/ui/art';
import { Button } from '@/shared/components/ui/button';
import { getApiErrorMessage } from '@/shared/services/api-error';

type PhotoCaptureIntroProps = {
  placeTitle: string;
  error: unknown;
  canRetry: boolean;
  onTakePhoto: () => void;
  onPickFromGallery: () => void;
  onRetry: () => void;
};

export function PhotoCaptureIntro({
  placeTitle,
  error,
  canRetry,
  onTakePhoto,
  onPickFromGallery,
  onRetry,
}: PhotoCaptureIntroProps) {
  const { t } = useTranslation(['catalog', 'common']);

  return (
    <View className="flex-1 justify-between gap-6 pb-4">
      <View className="flex-1 items-center justify-center gap-3 px-4">
        <BibiMascot pose="procurando" size={168} />
        <Text className="text-center font-sans-semibold text-3xl tracking-tight text-foreground">
          {t('catalog:destination', { place: placeTitle })}
        </Text>
        <Text className="text-center font-sans text-subhead leading-5.5 text-muted-foreground">
          {t('catalog:tip')}
        </Text>
      </View>

      {error ? (
        <View className="gap-3 rounded-lg bg-inset px-4 py-3.5">
          <Text className="text-center font-sans text-sm leading-5 text-destructive">
            {getApiErrorMessage(error)}
          </Text>
          {canRetry ? (
            <Button
              icon="refresh"
              label={t('common:retry')}
              size="sm"
              variant="ghost"
              onPress={onRetry}
            />
          ) : null}
        </View>
      ) : null}

      <View className="gap-3">
        <Button icon="camera" label={t('catalog:takePhoto')} onPress={onTakePhoto} />
        <Button
          icon="gallery"
          label={t('catalog:fromGallery')}
          variant="secondary"
          onPress={onPickFromGallery}
        />
      </View>
    </View>
  );
}
