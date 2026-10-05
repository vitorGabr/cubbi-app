import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { BibiMascot } from '@/features/assistant/components/bibi-mascot';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Card } from '@/shared/components/ui/card';

export function AssistantEntryCard() {
  const { t } = useTranslation(['assistant']);

  return (
    <Card
      accessibilityLabel={`${t('assistant:entry.title')}. ${t('assistant:entry.description')}`}
      className="flex-row items-center gap-3.5 px-4 py-3"
      variant="accent"
      onPress={openAssistant}>
      <BibiMascot pose="oi" size={52} />
      <View className="min-w-0 flex-1">
        <Text className="font-sans-extrabold text-subhead text-foreground">
          {t('assistant:entry.title')}
        </Text>
        <Text className="mt-0.5 font-sans text-footnote text-muted-foreground" numberOfLines={2}>
          {t('assistant:entry.description')}
        </Text>
      </View>
      <AppIcon colorClassName="accent-brand" name="chevron-right" size={16} />
    </Card>
  );
}

function openAssistant(): void {
  router.push('/assistant');
}
