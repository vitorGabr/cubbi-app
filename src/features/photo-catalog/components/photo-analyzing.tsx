import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { AppImage } from '@/shared/components/ui/app-image';
import { Spinner } from '@/shared/components/ui/spinner';

export function PhotoAnalyzing({ photoUri }: { photoUri: string | undefined }) {
  const { t } = useTranslation('catalog');

  return (
    <View className="flex-1 items-center justify-center gap-5 px-4">
      {photoUri ? (
        <AppImage
          accessibilityIgnoresInvertColors
          className="aspect-square w-full max-w-72 rounded-2xl bg-inset opacity-80"
          contentFit="cover"
          source={{ uri: photoUri }}
        />
      ) : null}
      <View className="items-center gap-1.5">
        <Spinner size="lg" />
        <Text className="font-sans-bold text-body text-foreground">{t('analyzing')}</Text>
        <Text className="font-sans text-subhead text-muted-foreground">{t('analyzingHint')}</Text>
      </View>
    </View>
  );
}
