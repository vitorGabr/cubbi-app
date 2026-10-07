import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { openMailApp } from '@/features/auth/services/open-mail-app';
import { AppIcon } from '@/shared/components/ui/app-icon';

export function OpenMailAppCard() {
  const { t } = useTranslation(['auth']);

  return (
    <Pressable
      accessibilityRole="button"
      className="flex-row items-center gap-3.5 rounded-2xl bg-accent p-4.5 active:opacity-80"
      onPress={() => void openMailApp()}>
      <View className="h-12 w-12 items-center justify-center rounded-md bg-primary">
        <AppIcon colorClassName="accent-primary-foreground" name="email" size={24} />
      </View>
      <View className="flex-1">
        <Text className="font-sans-bold text-subhead text-foreground">
          {t('auth:openMailApp.title')}
        </Text>
        <Text className="font-sans text-footnote text-muted-foreground">
          {t('auth:openMailApp.hint')}
        </Text>
      </View>
      <AppIcon colorClassName="accent-muted-foreground-3" name="chevron-right" size={16} />
    </Pressable>
  );
}
