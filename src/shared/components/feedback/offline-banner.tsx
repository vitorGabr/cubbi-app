import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { useOnlineStatus } from '@/shared/hooks/use-online-status';

export function OfflineBanner() {
  const { t } = useTranslation(['common']);
  const online = useOnlineStatus();
  const insets = useSafeAreaInsets();

  if (online) {
    return null;
  }

  return (
    <Animated.View
      entering={FadeInUp.duration(200)}
      exiting={FadeOutUp.duration(200)}
      pointerEvents="none"
      style={{ top: insets.top + 4 }}
      className="absolute inset-x-0 items-center">
      <View
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        className="flex-row items-center gap-1.5 rounded-full bg-foreground px-3.5 py-1.5 shadow-float">
        <AppIcon colorClassName="accent-background" name="cloud-off" size={14} />
        <Text className="font-sans-semibold text-xs text-background">
          {t('common:offline.banner')}
        </Text>
      </View>
    </Animated.View>
  );
}
