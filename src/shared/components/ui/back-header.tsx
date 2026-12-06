import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { IconButton } from '@/shared/components/ui/icon-button';
import { cn } from '@/shared/lib/cn';

type BackHeaderProps = {
  title?: string;
  titleView?: ReactNode;
  right?: ReactNode;
  icon?: 'back' | 'close';
  onBack?: () => void;
  className?: string;
};

export function BackHeader({
  title,
  titleView,
  right,
  icon = 'back',
  onBack = goBack,
  className,
}: BackHeaderProps) {
  const { t } = useTranslation('common');

  return (
    <View className={cn('min-h-11 flex-row items-center gap-3 px-4 pt-2', className)}>
      <IconButton
        accessibilityLabel={icon === 'close' ? t('close') : t('back')}
        icon={icon}
        onPress={onBack}
      />
      <View className="min-w-0 flex-1 flex-row items-center gap-2">
        {titleView ??
          (title ? (
            <Text
              accessibilityRole="header"
              className="font-sans-semibold text-body text-foreground"
              numberOfLines={1}>
              {title}
            </Text>
          ) : null)}
      </View>
      {right}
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
