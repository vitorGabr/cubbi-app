import { LinearGradient } from 'expo-linear-gradient';
import { Text, View } from 'react-native';

import { AppIconTile } from '@/shared/components/ui/brand-mark';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { usePrimaryGradient } from '@/shared/hooks/use-colors';

export function PremiumHero() {
  const gradient = usePrimaryGradient();

  return (
    <LinearGradient
      colors={gradient}
      end={{ x: 1, y: 1 }}
      start={{ x: 0, y: 0 }}
      style={{ borderRadius: 28 }}>
      <View className="h-55 items-center justify-center gap-2.5 overflow-hidden">
        <View className="absolute left-4 top-6 -rotate-12 opacity-90">
          <Icon3D name="chave" size={64} />
        </View>
        <View className="absolute bottom-5 right-4 rotate-12 opacity-90">
          <Icon3D name="fone-de-ouvido" size={64} />
        </View>
        <AppIconTile size={104} />
        <View className="rounded-sm bg-card px-3.5 py-1.5">
          <Text className="font-sans-extrabold text-[13px] tracking-[0.5px] text-primary">
            PREMIUM
          </Text>
        </View>
      </View>
    </LinearGradient>
  );
}
