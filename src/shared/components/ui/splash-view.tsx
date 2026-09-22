import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { AppIconTile } from '@/shared/components/ui/brand-mark';
import { ProgressBar } from '@/shared/components/ui/progress-bar';
import { usePrimaryGradient } from '@/shared/hooks/use-colors';

/** Proporções medidas na tela "Splash" do design (390 × 844). */
const LIGHT_HALO = { size: 1.333, top: 0.13, left: -0.167, color: '#FFFFFF', opacity: 0.16 };
const DARK_HALO = { size: 0.769, bottom: -0.095, right: -0.231, color: '#063C30', opacity: 0.35 };
const RING_SCALES = [
  { scale: 1, opacity: 0.14 },
  { scale: 1.33, opacity: 0.08 },
];

type HaloProps = {
  id: string;
  color: string;
  opacity: number;
  size: number;
  style: ViewStyle;
};

/**
 * O React Native não tem `radial-gradient`, então os halos do fundo são
 * desenhados em SVG — a mesma dependência já usada pelos glifos sociais.
 */
function Halo({ id, color, opacity, size, style }: HaloProps) {
  return (
    <Svg height={size} pointerEvents="none" style={[{ position: 'absolute' }, style]} width={size}>
      <Defs>
        <RadialGradient cx="50%" cy="50%" id={id} r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={opacity} />
          <Stop offset="0.7" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect fill={`url(#${id})`} height={size} width={size} />
    </Svg>
  );
}

export function SplashView() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const gradient = usePrimaryGradient();
  const { t } = useTranslation('ui');
  const compact = height < 650;
  const iconSize = compact ? 112 : 128;
  const ringSize = Math.min(width * 0.93, 440);

  return (
    <LinearGradient
      colors={gradient}
      end={{ x: 0.9, y: 1 }}
      start={{ x: 0.1, y: 0 }}
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' }}>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="absolute inset-0">
        <Halo
          color={LIGHT_HALO.color}
          id="splash-halo-light"
          opacity={LIGHT_HALO.opacity}
          size={width * LIGHT_HALO.size}
          style={{ top: height * LIGHT_HALO.top, left: width * LIGHT_HALO.left }}
        />
        <Halo
          color={DARK_HALO.color}
          id="splash-halo-dark"
          opacity={DARK_HALO.opacity}
          size={width * DARK_HALO.size}
          style={{ bottom: height * DARK_HALO.bottom, right: width * DARK_HALO.right }}
        />
        <View
          className="absolute inset-0 items-center justify-center"
          style={{ transform: [{ translateY: -height * 0.062 }] }}>
          {RING_SCALES.map(({ scale, opacity }) => (
            <View
              key={scale}
              className="absolute rounded-full border"
              style={{
                width: ringSize * scale,
                height: ringSize * scale,
                borderColor: `rgba(255, 255, 255, ${opacity})`,
              }}
            />
          ))}
        </View>
      </View>
      <View
        className="flex-1 items-center justify-center px-6"
        style={{
          paddingTop: insets.top,
          paddingBottom: insets.bottom + (compact ? 36 : 64),
          transform: [{ translateY: -height * 0.047 }],
        }}>
        <View style={{ boxShadow: '0px 24px 40px rgba(1, 45, 40, 0.35)' }}>
          <AppIconTile inverted transparent size={iconSize} />
        </View>
      </View>
      <View
        className="items-center gap-3.5 px-6"
        style={{ paddingBottom: insets.bottom + (compact ? 28 : 50) }}>
        <ProgressBar variant="inverse" className="h-1 w-30" />
        <Text className="text-center font-sans-semibold text-xs tracking-[1.4px] text-white/70">
          {t('splash.loading')}
        </Text>
      </View>
    </LinearGradient>
  );
}
