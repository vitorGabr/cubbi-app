import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { Spinner } from '@/shared/components/ui/spinner';

export function LoadingState({ label }: { label?: string }) {
  const { t } = useTranslation('ui');

  return (
    <View className="flex-1 items-center justify-center gap-3 px-8 py-12">
      <Spinner size="lg" />
      <Text className="text-center font-sans text-sm text-muted-foreground">
        {label ?? t('loadingState.label')}
      </Text>
    </View>
  );
}
