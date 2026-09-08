import { LinearGradient } from 'expo-linear-gradient';
import { Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIconTile, BrandWordmark } from '@/shared/components/ui/brand-mark';
import { ProgressBar } from '@/shared/components/ui/progress-bar';
import { colors } from '@/shared/design/theme';

const GRADIENT = [colors.primaryGradientFrom, colors.primaryGradientTo] as const;

export function SplashView() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const compact = height < 650;
  const iconSize = compact ? 120 : 156;
  const ringSize = Math.min(width * 0.93, 440);

  return (
    <LinearGradient
      colors={GRADIENT}
      end={{ x: 1, y: 1 }}
      start={{ x: 0, y: 0 }}
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' }}>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="absolute inset-0 items-center justify-center"
        style={{ transform: [{ translateY: -height * 0.06 }] }}>
        {[1, 1.33].map((scale) => (
          <View
            key={scale}
            className="absolute rounded-full border border-white/15"
            style={{
              width: ringSize * scale,
              height: ringSize * scale,
              opacity: scale === 1 ? 1 : 0.5,
            }}
          />
        ))}
      </View>
      <View
        className="flex-1 items-center justify-center px-6"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom + (compact ? 36 : 64) }}>
        <AppIconTile transparent size={iconSize} />
        <View className="mt-6 items-center gap-2">
          <BrandWordmark inverted size={compact ? 38 : 46} />
          <Text className="text-center font-sans-medium text-[17px] leading-[23px] text-white/85">
            {'Nunca mais esqueça\nonde guardou'}
          </Text>
        </View>
      </View>
      <View
        className="items-center gap-4 px-6"
        style={{ paddingBottom: insets.bottom + (compact ? 24 : 52) }}>
        <ProgressBar variant="inverse" className="h-1 w-[120px]" />
        <Text className="text-center font-sans-semibold text-xs tracking-[1.5px] text-white/70">
          CARREGANDO
        </Text>
      </View>
    </LinearGradient>
  );
}
