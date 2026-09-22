import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { AppIconTile, BrandWordmark } from '@/shared/components/ui/brand-mark';
import { NativeHeader } from '@/shared/components/ui/native-header';
import { NavIcon } from '@/shared/components/ui/nav-icon';
import { hasNativeHeader } from '@/shared/lib/native-header';

const GEAR_SIZE = 34;

export function HomeHeader() {
  if (hasNativeHeader) {
    return (
      <NativeHeader
        left={
          <View className="flex-row items-center gap-2.5">
            <AppIconTile transparent className="-m-1" size={40} />
            <BrandWordmark size={28} />
          </View>
        }
        right={<SettingsButton />}
      />
    );
  }

  return (
    <View className="flex-row items-center justify-between py-2">
      <View className="flex-row items-center gap-2.5">
        <AppIconTile transparent className="-m-1.5" size={46} />
        <BrandWordmark size={34} />
      </View>
      <SettingsButton />
    </View>
  );
}

function SettingsButton() {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <Pressable
      accessibilityLabel={t('nodes:home.settings')}
      accessibilityRole="button"
      className="active:opacity-60"
      hitSlop={10}
      onPress={openSettings}>
      <NavIcon name="gear" size={GEAR_SIZE} tintColorClassName="accent-primary" />
    </Pressable>
  );
}

function openSettings(): void {
  router.navigate('/settings');
}
