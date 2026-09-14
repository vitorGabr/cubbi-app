import { router } from 'expo-router';
import { View } from 'react-native';

import { AppIconTile, BrandWordmark } from '@/shared/components/ui/brand-mark';
import { IconButton } from '@/shared/components/ui/icon-button';

export function HomeHeader() {
  return (
    <View className="flex-row items-center justify-between py-2">
      <View className="flex-row items-center gap-2.5">
        <AppIconTile transparent size={40} />
        <BrandWordmark />
      </View>
      <IconButton
        accessibilityLabel="Configurações"
        colorClassName="accent-primary"
        icon="settings"
        variant="ghost"
        onPress={() => router.navigate('/settings')}
      />
    </View>
  );
}
