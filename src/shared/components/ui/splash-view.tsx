import { LinearGradient } from 'expo-linear-gradient';
import { Text, View } from 'react-native';

import { AppIconTile, BrandWordmark } from '@/shared/components/ui/brand-mark';
import { colors } from '@/shared/design/theme';

const GRADIENT = [colors.primaryGradientFrom, colors.primaryGradientTo] as const;

/** Tela de boot em JS, desenhada sobre a splash nativa enquanto fontes e sessão resolvem. */
export function SplashView() {
  return (
    <LinearGradient
      colors={GRADIENT}
      end={{ x: 1, y: 1 }}
      start={{ x: 0, y: 0 }}
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}>
      <View className="flex-1 items-center justify-center gap-7">
        <AppIconTile framed size={200} />
        <BrandWordmark inverted size={44} />
      </View>
      <Text className="pb-16 text-center font-sans-semibold text-[17px] text-white/90">
        Nunca mais esqueça onde guardou
      </Text>
    </LinearGradient>
  );
}
