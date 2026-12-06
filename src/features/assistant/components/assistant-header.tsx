import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { IconButton } from '@/shared/components/ui/icon-button';

type AssistantHeaderProps = {
  canClear: boolean;
  onClear: () => void;
};

export function AssistantHeader({ canClear, onClear }: AssistantHeaderProps) {
  const { t } = useTranslation(['assistant']);

  return (
    <View className="min-h-15 flex-row items-center gap-3 px-4 py-2">
      <IconButton
        accessibilityLabel={t('assistant:back')}
        icon="back"
        onPress={() => router.back()}
      />
      <Text
        accessibilityRole="header"
        className="flex-1 text-center font-sans-semibold text-body text-foreground">
        {t('assistant:name')}
      </Text>
      <IconButton
        accessibilityLabel={t('assistant:newChat')}
        disabled={!canClear}
        icon="new-chat"
        onPress={onClear}
      />
    </View>
  );
}
