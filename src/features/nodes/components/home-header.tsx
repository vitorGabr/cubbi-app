import { router } from 'expo-router';
import { View } from 'react-native';

import { AppIconTile, BrandWordmark } from '@/shared/components/ui/brand-mark';
import { IconButton } from '@/shared/components/ui/icon-button';
import { NativeHeader } from '@/shared/components/ui/native-header';
import { hasNativeHeader } from '@/shared/lib/native-header';

export function HomeHeader() {
  if (hasNativeHeader) {
    return (
      <NativeHeader
        actions={[{ label: 'Configurações', icon: 'settings', onPress: openSettings }]}
        left={
          <View className="flex-row items-center gap-2">
            <AppIconTile transparent size={30} />
            <BrandWordmark size={24} />
          </View>
        }
      />
    );
  }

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
        onPress={openSettings}
      />
    </View>
  );
}

function openSettings(): void {
  router.navigate('/settings');
}
