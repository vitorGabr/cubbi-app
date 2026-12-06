import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { openMailApp } from '@/features/auth/services/open-mail-app';
import { AppIcon } from '@/shared/components/ui/app-icon';

export function OpenMailAppCard() {
  const { t } = useTranslation(['auth']);

  return (
    <Pressable
      accessibilityHint={t('auth:openMailApp.hint')}
      accessibilityRole="button"
      className="flex-row items-center gap-3.5 rounded-panel border border-border bg-card p-4 active:bg-secondary"
      onPress={() => void openMailApp()}>
      <View className="size-12 items-center justify-center rounded-md bg-accent">
        <AppIcon colorClassName="accent-accent-foreground" name="email" size={22} />
      </View>
      <View className="min-w-0 flex-1 gap-0.75">
        <Text className="font-sans-semibold text-subhead text-foreground">
          {t('auth:openMailApp.title')}
        </Text>
        <Text className="font-sans text-footnote text-muted-foreground">
          {t('auth:openMailApp.hint')}
        </Text>
      </View>
      <AppIcon colorClassName="accent-muted-foreground" name="chevron-right" size={18} />
    </Pressable>
  );
}
