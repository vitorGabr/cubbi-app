import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { IconButton } from '@/shared/components/ui/icon-button';

type TopBarProps = {
  title?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onBack?: () => void;
};

export function TopBar({ title, leading, trailing, onBack = goBack }: TopBarProps) {
  const { t } = useTranslation('ui');

  return (
    <View className="min-h-15 flex-row items-center gap-3 px-4 py-2">
      <IconButton accessibilityLabel={t('screenHeader.back')} icon="back" onPress={onBack} />
      <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
        {leading}
        {title ? (
          <Text
            accessibilityRole="header"
            className="min-w-0 flex-1 font-sans-semibold text-body text-foreground"
            numberOfLines={1}>
            {title}
          </Text>
        ) : null}
      </View>
      {trailing}
    </View>
  );
}

function goBack(): void {
  router.back();
}
