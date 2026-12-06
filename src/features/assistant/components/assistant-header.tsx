import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { BibiMascot } from '@/shared/components/ui/art';
import type { BibiPose } from '@/shared/components/ui/art';
import { IconButton } from '@/shared/components/ui/icon-button';

type AssistantHeaderProps = {
  pose: BibiPose;
  canClear: boolean;
  onClear: () => void;
};

export function AssistantHeader({ pose, canClear, onClear }: AssistantHeaderProps) {
  const { t } = useTranslation(['assistant']);

  return (
    <View className="min-h-11 flex-row items-center justify-between px-4 pt-2">
      <IconButton accessibilityLabel={t('assistant:back')} icon="back" onPress={goBack} />
      <View className="flex-row items-center gap-2">
        <View className="size-8 items-center justify-center overflow-hidden rounded-full bg-accent">
          <BibiMascot pose={pose} size={30} />
        </View>
        <Text accessibilityRole="header" className="font-sans-semibold text-body text-foreground">
          {t('assistant:name')}
        </Text>
      </View>
      <IconButton
        accessibilityLabel={t('assistant:newChat')}
        disabled={!canClear}
        icon="new-chat"
        onPress={onClear}
      />
    </View>
  );
}

function goBack(): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}
